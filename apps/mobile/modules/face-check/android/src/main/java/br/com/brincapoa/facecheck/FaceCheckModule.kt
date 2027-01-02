package br.com.brincapoa.facecheck

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FaceCheckModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FaceCheck")

    AsyncFunction("countFaces") { uri: String, promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val image = InputImage.fromFilePath(context, Uri.parse(uri))
      val detector = FaceDetection.getClient(
        FaceDetectorOptions.Builder()
          .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
          // Procura também rostos pequenos, ao fundo.
          .setMinFaceSize(0.03f)
          .build()
      )
      detector.process(image)
        .addOnSuccessListener { faces -> promise.resolve(faces.size) }
        .addOnFailureListener { error -> promise.reject("ERR_FACE_CHECK", error.message, error) }
        .addOnCompleteListener { detector.close() }
    }
  }
}
