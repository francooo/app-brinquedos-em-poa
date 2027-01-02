import type { Place } from '@brinca/shared';
import { sql } from 'drizzle-orm';
import {
  boolean, check, doublePrecision, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

export const placeStatus = pgEnum('place_status', ['pending', 'published', 'rejected']);
export const placeType = pgEnum('place_type', ['free', 'paid']);
export const placeOrigin = pgEnum('place_origin', ['discovery', 'community', 'team']);
export const zone = pgEnum('zone', ['centro', 'norte', 'sul', 'leste']);
export const userRole = pgEnum('user_role', ['family', 'curator']);
export const moderationStatus = pgEnum('moderation_status', ['pending', 'approved', 'rejected']);

const id = () => uuid('id').primaryKey().defaultRandom();
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at('created_at').notNull().defaultNow();

export const users = pgTable('users', {
  id: id(),
  googleSub: text('google_sub').notNull().unique(),
  name: text('name').notNull(),
  role: userRole('role').notNull().default('family'),
  createdAt: createdAt(),
});

export const sessions = pgTable(
  'sessions',
  {
    // Só o hash é guardado: um vazamento do banco não entrega sessões válidas.
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: at('expires_at').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

export const places = pgTable(
  'places',
  {
    id: id(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    emoji: text('emoji').notNull(),
    gradient: text('gradient').array().notNull(),
    type: placeType('type').notNull(),
    priceLabel: text('price_label'),
    ageMin: integer('age_min'),
    ageMax: integer('age_max'),
    zone: zone('zone').notNull(),
    neighborhood: text('neighborhood').notNull(),
    address: text('address').notNull(),
    lat: doublePrecision('lat'),
    lng: doublePrecision('lng'),
    mapX: doublePrecision('map_x'),
    mapY: doublePrecision('map_y'),
    hours: text('hours'),
    description: text('description').notNull().default(''),
    outdoor: boolean('outdoor'),
    features: jsonb('features').$type<Place['features']>().notNull(),
    status: placeStatus('status').notNull().default('pending'),
    origin: placeOrigin('origin').notNull(),
    suggestedBy: uuid('suggested_by').references(() => users.id, { onDelete: 'set null' }),
    publishedAt: at('published_at'),
    createdAt: createdAt(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('places_status_published_idx').on(t.status, t.publishedAt),
    check('places_age_range', sql`${t.ageMin} is null or ${t.ageMax} is null or ${t.ageMin} <= ${t.ageMax}`),
    check('places_published_at', sql`${t.status} <> 'published' or ${t.publishedAt} is not null`),
  ],
);

export const placeSources = pgTable(
  'place_sources',
  {
    id: id(),
    placeId: uuid('place_id').notNull().references(() => places.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    evidence: text('evidence'),
    collectedAt: at('collected_at').notNull().defaultNow(),
  },
  (t) => [uniqueIndex('place_sources_place_url_idx').on(t.placeId, t.url)],
);

/** Guarda apenas faixas etárias: sem nome nem nascimento das crianças (LGPD). */
export const familyProfiles = pgTable('family_profiles', {
  userId: uuid('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  ageRanges: text('age_ranges').array().notNull().default(sql`'{}'::text[]`),
  homeNeighborhood: text('home_neighborhood'),
  notifyNewPlaces: boolean('notify_new_places').notNull().default(false),
  notifyRain: boolean('notify_rain').notNull().default(false),
  updatedAt: at('updated_at').notNull().defaultNow(),
});

export const favorites = pgTable(
  'favorites',
  {
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    placeId: uuid('place_id').notNull().references(() => places.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.placeId] })],
);

export const reviews = pgTable(
  'reviews',
  {
    id: id(),
    placeId: uuid('place_id').notNull().references(() => places.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    stars: integer('stars').notNull(),
    comment: text('comment'),
    /** Escondida depois de várias denúncias; não conta na nota. */
    hidden: boolean('hidden').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('reviews_place_user_idx').on(t.placeId, t.userId),
    check('reviews_stars_range', sql`${t.stars} between 1 and 5`),
  ],
);

/** Uma denúncia por pessoa: com várias, o conteúdo sai do ar sozinho. */
export const reports = pgTable(
  'reports',
  {
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    /** Id da avaliação ou do lugar. */
    targetId: uuid('target_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.targetId, t.userId] })],
);

/** Toda foto nasce pendente: pode mostrar crianças. */
export const photos = pgTable(
  'photos',
  {
    id: id(),
    placeId: uuid('place_id').notNull().references(() => places.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    status: moderationStatus('status').notNull().default('pending'),
    createdAt: createdAt(),
  },
  (t) => [index('photos_place_status_idx').on(t.placeId, t.status)],
);

export const pushTokens = pgTable('push_tokens', {
  token: text('token').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
});

export const notifications = pgTable(
  'notifications',
  {
    id: id(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    body: text('body').notNull(),
    placeId: uuid('place_id').references(() => places.id, { onDelete: 'set null' }),
    readAt: at('read_at'),
    createdAt: createdAt(),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.createdAt)],
);

export const auditLog = pgTable('audit_log', {
  id: id(),
  actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
  action: text('action').notNull(),
  entity: text('entity').notNull(),
  entityId: text('entity_id').notNull(),
  details: jsonb('details'),
  createdAt: createdAt(),
});
