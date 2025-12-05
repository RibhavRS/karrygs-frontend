import { Component, OnInit, OnDestroy, ViewChild, ElementRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RecommendationService } from '../services/recommendation.service';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss'
})
export class HomePageComponent implements OnInit, OnDestroy {
  @ViewChild('videoElement', { static: false }) videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement', { static: false }) canvasElement!: ElementRef<HTMLCanvasElement>;

  private stream: MediaStream | null = null;

  // Camera workflow states
  isWebcamActive = signal(false);
  webcamError = signal<string | null>(null);
  isPhotoCaptured = signal(false);
  capturedPhotoBlob = signal<Blob | null>(null);
  capturedImageUrl = signal<string | null>(null);
  isAnalyzing = signal(false);
  analysisError = signal<string | null>(null);

  // Login overlay properties
  isLoginOverlayOpen = signal(false);
  isCameraOverlayOpen = signal(false);
  isLoginMode = signal(true); // true for login, false for signup
  loginFormData = signal({
    name: '',
    email: '',
    password: '',
    dob: ''
  });

  constructor(
    private recommendationService: RecommendationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Subscribe to recommendation service observables
    this.recommendationService.loading$.subscribe(loading => {
      this.isAnalyzing.set(loading);
    });

    this.recommendationService.error$.subscribe(error => {
      if (error) {
        this.analysisError.set(error.message || 'An error occurred');
      } else {
        this.analysisError.set(null);
      }
    });

    // Check backend connectivity on initialization
    this.checkBackendConnectivity();
  }

  ngOnDestroy(): void {
    this.stopWebcam();
  }

  /**
   * Scroll to a specific section
   */
  scrollToSection(sectionId: string): void {
    const section = document.getElementById(sectionId);
    if (section) {
      section.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }
  }

  /**
   * Start webcam
   */
  async startWebcam(): Promise<void> {
    try {
      this.webcamError.set(null);
      
      if (!this.videoElement?.nativeElement) {
        throw new Error('Video element not available');
      }
      
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media devices not supported in this browser');
      }

      // Ensure any existing stream is stopped
      if (this.stream) {
        this.stream.getTracks().forEach(track => track.stop());
        this.stream = null;
      }

      const constraints = {
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.videoElement.nativeElement.srcObject = this.stream;
      this.isWebcamActive.set(true);
      
      // Wait for video to be ready
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Video loading timeout'));
        }, 10000);
        
        this.videoElement.nativeElement.addEventListener('loadedmetadata', () => {
          clearTimeout(timeout);
          resolve();
        }, { once: true });
        
        this.videoElement.nativeElement.addEventListener('error', () => {
          clearTimeout(timeout);
          reject(new Error('Video element error'));
        }, { once: true });
      });
      
    } catch (error: unknown) {
      console.error('Error accessing webcam:', error);
      
      if (error instanceof DOMException) {
        if (error.name === 'NotAllowedError') {
          this.webcamError.set('Camera access denied. Please allow camera permissions and refresh the page.');
        } else if (error.name === 'NotFoundError') {
          this.webcamError.set('No camera found. Please connect a camera and refresh the page.');
        } else if (error.name === 'NotReadableError') {
          this.webcamError.set('Camera is already in use by another application.');
        } else {
          const errorMessage = error.message || 'Unknown camera error';
          this.webcamError.set(`Camera error: ${errorMessage}`);
        }
      } else if (error instanceof Error) {
        this.webcamError.set(error.message || 'Unable to access webcam. Please check permissions and try again.');
      } else {
        const errorMessage = typeof error === 'string' ? error : 'Unable to access webcam. Please check permissions and try again.';
        this.webcamError.set(errorMessage);
      }
    }
  }

  /**
   * Stop webcam
   */
  stopWebcam(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => {
        track.stop();
      });
      this.stream = null;
    }
    
    if (this.videoElement?.nativeElement) {
      this.videoElement.nativeElement.srcObject = null;
      this.videoElement.nativeElement.load();
    }
    
    if (this.canvasElement?.nativeElement) {
      const context = this.canvasElement.nativeElement.getContext('2d');
      if (context) {
        context.clearRect(0, 0, this.canvasElement.nativeElement.width, this.canvasElement.nativeElement.height);
      }
    }
    
    this.isWebcamActive.set(false);
    this.webcamError.set(null);
  }

  /**
   * Capture photo from webcam
   */
  capturePhoto(): void {
    if (!this.isWebcamActive()) {
      this.webcamError.set('Webcam is not active');
      return;
    }

    if (!this.canvasElement?.nativeElement || !this.videoElement?.nativeElement) {
      this.webcamError.set('Camera elements not available');
      return;
    }

    const canvas = this.canvasElement.nativeElement;
    const video = this.videoElement.nativeElement;
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          this.capturedImageUrl.set(url);
          this.capturedPhotoBlob.set(blob);
          this.isPhotoCaptured.set(true);
        }
      }, 'image/jpeg', 0.8);
    }
  }

  /**
   * Submit captured photo for analysis
   */
  submitPhotoForAnalysis(): void {
    const blob = this.capturedPhotoBlob();
    if (!blob) {
      this.webcamError.set('No photo captured');
      return;
    }

    const imageFile = new File([blob], 'captured-photo.jpg', { type: 'image/jpeg' });
    
    this.isAnalyzing.set(true);
    this.isPhotoCaptured.set(false);
    
    const imageUrl = this.capturedImageUrl();
    if (imageUrl) {
      localStorage.setItem('capturedImageUrl', imageUrl);
    }
    
    this.callBackendAPIAndNavigate(imageFile);
  }

  /**
   * Retake photo
   */
  retakePhoto(): void {
    this.isPhotoCaptured.set(false);
    this.capturedPhotoBlob.set(null);
    this.capturedImageUrl.set(null);
    this.webcamError.set(null);
  }

  /**
   * Call backend API with captured image and navigate to results
   */
  private callBackendAPIAndNavigate(imageFile: File): void {
    this.isAnalyzing.set(true);
    this.analysisError.set(null);

    this.recommendationService.uploadImageToBackend(imageFile).subscribe({
      next: (response) => {
        console.log('✅ Image uploaded successfully:', response);
        
        const analysisData = {
          faceShape: 'Oval',
          skinTone: 'Warm',
          hairType: 'Medium',
          eyeColor: 'Brown',
          wearsGlasses: false,
          hairLength: 'Short',
          age: this.calculateAge(),
          uploadedImage: response,
          recommendations: {
            haircuts: [
              { id: '1', name: 'Classic Short Cut', description: 'Perfect for oval faces', confidence: 0.95, category: 'short' },
              { id: '2', name: 'Textured Crop', description: 'Modern and versatile', confidence: 0.87, category: 'short' },
              { id: '3', name: 'Side Part', description: 'Timeless and professional', confidence: 0.82, category: 'medium' }
            ],
            glasses: [
              { id: '1', name: 'Round Frames', type: 'round', color: 'Black', material: 'Acetate', description: 'Classic and versatile', confidence: 0.92 },
              { id: '2', name: 'Rectangular Frames', type: 'rectangular', color: 'Tortoise', material: 'Acetate', description: 'Professional and refined', confidence: 0.88 }
            ],
            clothingColors: [
              { id: '1', category: 'tops', colors: ['Cream', 'Camel', 'Warm White'], description: 'Warm tones complement your skin', confidence: 0.90 },
              { id: '2', category: 'bottoms', colors: ['Khaki', 'Brown', 'Olive'], description: 'Earth tones work well', confidence: 0.85 }
            ]
          }
        };

        localStorage.setItem('analysisData', JSON.stringify(analysisData));
        
        this.isCameraOverlayOpen.set(false);
        this.stopWebcam();
        
        this.router.navigate(['/results']);
        
        this.isAnalyzing.set(false);
      },
      error: (error) => {
        console.error('❌ Error uploading image:', error);
        this.analysisError.set('Failed to upload image to backend. Please try again.');
        this.isAnalyzing.set(false);
      }
    });
  }

  /**
   * Calculate age from date of birth
   */
  private calculateAge(): number {
    const dob = this.loginFormData().dob;
    if (!dob) return 25;
    
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  }

  /**
   * Check backend connectivity
   */
  private checkBackendConnectivity(): void {
    this.recommendationService.checkConnectivity().subscribe({
      next: (isConnected) => {
        if (isConnected) {
          console.log('✅ Backend is connected and ready');
        } else {
          console.warn('⚠️ Backend connectivity check failed');
        }
      },
      error: (error) => {
        console.error('❌ Backend connectivity error:', error);
      }
    });
  }

  // Login overlay methods
  openLoginOverlay(): void {
    this.isLoginOverlayOpen.set(true);
  }

  closeLoginOverlay(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.isLoginOverlayOpen.set(false);
  }

  setAuthMode(mode: 'login' | 'signup'): void {
    this.isLoginMode.set(mode === 'login');
    this.loginFormData.set({
      name: '',
      email: '',
      password: '',
      dob: ''
    });
  }

  onAuthSubmit(): void {
    const formData = this.loginFormData();
    const isLogin = this.isLoginMode();
    
    console.log(`${isLogin ? 'Login' : 'Signup'} attempt:`, formData);
    
    if (isLogin) {
      if (formData.email && formData.password) {
        this.processLogin(formData);
      }
    } else {
      if (formData.name && formData.email && formData.password && formData.dob) {
        this.processSignup(formData);
      }
    }
  }

  private processLogin(formData: any): void {
    console.log('Processing login with:', { email: formData.email, password: formData.password });
    
    setTimeout(() => {
      console.log('Login successful!');
      this.closeLoginOverlay();
      this.resetFormData();
    }, 1000);
  }

  private processSignup(formData: any): void {
    console.log('Processing signup with:', formData);
    
    setTimeout(() => {
      console.log('Signup successful!');
      this.closeLoginOverlay();
      this.resetFormData();
    }, 1000);
  }

  private resetFormData(): void {
    this.loginFormData.set({
      name: '',
      email: '',
      password: '',
      dob: ''
    });
  }

  updateLoginFormData(field: 'name' | 'email' | 'password' | 'dob', value: string): void {
    const currentData = this.loginFormData();
    this.loginFormData.set({
      ...currentData,
      [field]: value
    });
  }

  // Camera overlay methods
  openCameraOverlay(): void {
    this.isCameraOverlayOpen.set(true);
    this.webcamError.set(null);
    this.capturedImageUrl.set(null);
    this.isAnalyzing.set(false);
    this.isPhotoCaptured.set(false);
    this.capturedPhotoBlob.set(null);
  }

  closeCameraOverlay(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.isCameraOverlayOpen.set(false);
    this.stopWebcam();
  }
}
