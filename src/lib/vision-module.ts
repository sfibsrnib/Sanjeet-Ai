import * as faceapi from 'face-api.js';

export class VisionModule {
  private isLoaded = false;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private stream: MediaStream | null = null;

  async loadModels() {
    if (this.isLoaded) return;
    
    const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
    ]);
    
    this.isLoaded = true;
  }

  async start(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
    this.videoElement = video;
    this.canvasElement = canvas;

    this.stream = await navigator.mediaDevices.getUserMedia({ 
      video: { facingMode: 'user' } 
    });
    this.videoElement.srcObject = this.stream;

    return new Promise<void>((resolve) => {
      this.videoElement!.onloadedmetadata = () => {
        this.videoElement!.play();
        resolve();
      };
    });
  }

  async detect() {
    if (!this.videoElement || !this.canvasElement || !this.isLoaded) return null;

    // Ensure video has valid dimensions before processing
    if (this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) {
      return null;
    }

    const detections = await faceapi.detectSingleFace(
      this.videoElement, 
      new faceapi.TinyFaceDetectorOptions()
    ).withFaceLandmarks().withFaceExpressions();

    if (detections) {
      const displaySize = { 
        width: this.videoElement.videoWidth, 
        height: this.videoElement.videoHeight 
      };
      faceapi.matchDimensions(this.canvasElement, displaySize);
      const resizedDetections = faceapi.resizeResults(detections, displaySize);
      
      const ctx = this.canvasElement.getContext('2d');
      ctx?.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
      faceapi.draw.drawDetections(this.canvasElement, resizedDetections);
      faceapi.draw.drawFaceExpressions(this.canvasElement, resizedDetections);

      return {
        expression: detections.expressions.asSortedArray()[0].expression,
        probability: detections.expressions.asSortedArray()[0].probability
      };
    }

    return null;
  }

  stop() {
    this.stream?.getTracks().forEach(track => track.stop());
    if (this.videoElement) this.videoElement.srcObject = null;
  }
}
