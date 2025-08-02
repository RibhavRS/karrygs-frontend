import { Component, OnInit, OnDestroy, ViewChild, ElementRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RecommendationService, RecommendationRequest, HaircutRecommendation, ComprehensiveAnalysisResponse, FaceAnalysisResponse } from '../services/recommendation.service';
import { RecommendationResultComponent, StyleAnalysis } from '../recommendation-result/recommendation-result.component';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.scss'
})
export class HomePageComponent implements OnInit, OnDestroy {
  @ViewChild('videoElement', { static: true }) videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasElement', { static: true }) canvasElement!: ElementRef<HTMLCanvasElement>;

  private stream: MediaStream | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];

  // Signals for reactive state management
  isWebcamActive = signal(false);
  isRecording = signal(false);
  webcamError = signal<string | null>(null);
  recordedVideoUrl = signal<string | null>(null);

  // Recommendation service integration
  recommendations = signal<HaircutRecommendation[]>([]);
  isAnalyzing = signal(false);
  analysisError = signal<string | null>(null);
  
  // Style analysis for recommendation result component
  styleAnalysis = signal<StyleAnalysis | null>(null);
  showResults = signal(false);
  
  // Face analysis results
  faceAnalysis = signal<FaceAnalysisResponse | null>(null);
  
  // Captured image and API response
  capturedImageUrl = signal<string | null>(null);
  apiResponse = signal<any | null>(null);
  
  // Additional recommendations
  additionalRecommendations = signal<any | null>(null);
  isLoadingMoreRecommendations = signal<boolean>(false);

  constructor(private recommendationService: RecommendationService) {}

  ngOnInit(): void {
    // Subscribe to recommendation service observables
    this.recommendationService.loading$.subscribe(loading => {
      this.isAnalyzing.set(loading);
    });

    this.recommendationService.error$.subscribe(error => {
      if (error) {
        this.analysisError.set(error.message);
      } else {
        this.analysisError.set(null);
      }
    });

    this.recommendationService.recommendations$.subscribe(recommendations => {
      this.recommendations.set(recommendations);
    });

    // Automatically start webcam when component loads
    this.autoStartWebcam();
  }

  ngOnDestroy(): void {
    this.stopWebcam();
  }

  async startWebcam(): Promise<void> {
    try {
      this.webcamError.set(null);
      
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
    } catch (error) {
      console.error('Error accessing webcam:', error);
      this.webcamError.set('Unable to access webcam. Please check permissions.');
    }
  }

  /**
   * Automatically start webcam when component loads
   * This method handles the automatic webcam initialization
   */
  private async autoStartWebcam(): Promise<void> {
    try {
      // Check if mediaDevices is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('Media devices not supported');
        this.webcamError.set('Camera not supported in this browser.');
        return;
      }

      // Check if we already have an active stream
      if (this.isWebcamActive()) {
        console.log('Webcam already active');
        return;
      }

      console.log('Auto-starting webcam...');
      await this.startWebcam();
      
      // Add event listener for when video is ready
      this.videoElement.nativeElement.addEventListener('loadedmetadata', () => {
        console.log('Webcam auto-started successfully');
      });

    } catch (error) {
      console.error('Error auto-starting webcam:', error);
      // Don't show error to user for auto-start, just log it
      // User can still manually start webcam if needed
    }
  }

  stopWebcam(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    if (this.videoElement.nativeElement.srcObject) {
      this.videoElement.nativeElement.srcObject = null;
    }
    
    this.isWebcamActive.set(false);
    this.isRecording.set(false);
    this.recordedChunks = [];
  }

  startRecording(): void {
    if (!this.stream) {
      this.webcamError.set('No webcam stream available');
      return;
    }

    try {
      this.recordedChunks = [];
      this.mediaRecorder = new MediaRecorder(this.stream);
      
      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordedChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        this.recordedVideoUrl.set(url);
      };

      this.mediaRecorder.start();
      this.isRecording.set(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      this.webcamError.set('Unable to start recording');
    }
  }

  stopRecording(): void {
    if (this.mediaRecorder && this.isRecording()) {
      this.mediaRecorder.stop();
      this.isRecording.set(false);
    }
  }

  captureAndAnalyze(): void {
    if (!this.isWebcamActive()) {
      this.webcamError.set('Webcam is not active');
      return;
    }

    const canvas = this.canvasElement.nativeElement;
    const video = this.videoElement.nativeElement;
    const context = canvas.getContext('2d');

    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert canvas to blob and create URL for display
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          this.capturedImageUrl.set(url);
          
          // Convert blob to File object for API call
          const imageFile = new File([blob], 'captured-photo.jpg', { type: 'image/jpeg' });
          
          // Call backend API
          this.callBackendAPI(imageFile);
        }
      }, 'image/jpeg', 0.8);
    }
  }

  /**
   * Call backend API with captured image
   */
  private callBackendAPI(imageFile: File): void {
    this.isAnalyzing.set(true);
    this.analysisError.set(null);

    // Placeholder API URL - replace with actual endpoint
    const apiUrl = 'https://api.example.com/analyze-face';
    
    const formData = new FormData();
    formData.append('image', imageFile);

    // Simulate API call with timeout
    setTimeout(() => {
      // Mock API response
      const mockResponse = {
        faceShape: 'Oval',
        skinTone: 'Warm',
        recommendations: {
          haircuts: [
            { name: 'Classic Short Cut', description: 'Perfect for oval faces' },
            { name: 'Textured Crop', description: 'Modern and versatile' },
            { name: 'Side Part', description: 'Timeless and professional' }
          ],
          glasses: [
            { name: 'Round Frames', description: 'Classic and versatile' },
            { name: 'Rectangular Frames', description: 'Professional and refined' }
          ],
          clothingColors: [
            { category: 'Tops', description: 'Cream, Camel, Warm White' },
            { category: 'Bottoms', description: 'Khaki, Brown, Olive' }
          ]
        }
      };

      this.apiResponse.set(mockResponse);
      this.isAnalyzing.set(false);
      console.log('API response received:', mockResponse);
    }, 2000); // Simulate 2-second API call
  }

  /**
   * Get additional recommendations based on analyzed face and skin type
   */
  getMoreRecommendations(): void {
    if (!this.apiResponse()) {
      this.analysisError.set('No analysis results available');
      return;
    }

    this.isLoadingMoreRecommendations.set(true);
    this.analysisError.set(null);

    // Placeholder API URL for additional recommendations
    const apiUrl = 'https://api.example.com/additional-recommendations';
    
    // Prepare request data based on current analysis
    const requestData = {
      faceShape: this.apiResponse()?.faceShape,
      skinTone: this.apiResponse()?.skinTone,
      currentRecommendations: this.apiResponse()?.recommendations
    };

    // Simulate API call with timeout
    setTimeout(() => {
      // Mock additional recommendations response
      const mockAdditionalResponse = {
        clothing: [
          { name: 'Casual Blazer', description: 'Perfect for oval faces with warm skin tone' },
          { name: 'V-Neck Sweaters', description: 'Elongates the face and complements warm undertones' },
          { name: 'Structured Jackets', description: 'Adds definition to your natural features' }
        ],
        colors: [
          { name: 'Autumn Palette', description: 'Rich earth tones: terracotta, olive, mustard' },
          { name: 'Warm Neutrals', description: 'Cream, camel, and warm beige combinations' },
          { name: 'Jewel Tones', description: 'Deep emerald, burgundy, and navy for contrast' }
        ],
        accessories: [
          { name: 'Leather Watch', description: 'Classic timepiece that complements warm skin' },
          { name: 'Gold Jewelry', description: 'Warm metals enhance your natural undertones' },
          { name: 'Structured Bag', description: 'Clean lines that match your face shape' }
        ]
      };

      this.additionalRecommendations.set(mockAdditionalResponse);
      this.isLoadingMoreRecommendations.set(false);
      console.log('Additional recommendations received:', mockAdditionalResponse);
    }, 1500); // Simulate 1.5-second API call
  }

  /**
   * Analyze face and get comprehensive style recommendations
   */
  private analyzeFaceAndGetRecommendations(imageFile: File): void {
    try {
      // First, analyze the face using the new analyzeFace method
      this.recommendationService.analyzeFace(imageFile).subscribe({
        next: (faceResponse: FaceAnalysisResponse) => {
          console.log('Face analysis received:', faceResponse);
          this.faceAnalysis.set(faceResponse);
          this.analysisError.set(null);
          
          // Create style analysis based on face analysis results
          const styleAnalysis: StyleAnalysis = {
            faceShape: faceResponse.faceShape.type,
            skinTone: faceResponse.skinTone.type,
            hairType: 'medium', // Default, could be enhanced with more analysis
            eyeColor: 'brown', // Default, could be enhanced with more analysis
            confidence: faceResponse.faceShape.confidence,
            recommendations: {
              haircuts: this.generateHaircutRecommendations(faceResponse),
              glasses: this.generateGlassesRecommendations(faceResponse),
              clothingColors: this.generateClothingColorRecommendations(faceResponse)
            }
          };
          
          this.styleAnalysis.set(styleAnalysis);
          this.showResults.set(true);
        },
        error: (error) => {
          console.error('Error analyzing face:', error);
          this.analysisError.set('Failed to analyze face. Please try again.');
        }
      });
    } catch (error) {
      console.error('Error processing photo:', error);
      this.analysisError.set('Error processing photo. Please try again.');
    }
  }

  /**
   * Generate haircut recommendations based on face analysis
   */
  private generateHaircutRecommendations(faceAnalysis: FaceAnalysisResponse): HaircutRecommendation[] {
    const faceShape = faceAnalysis.faceShape.type.toLowerCase();
    const confidence = faceAnalysis.faceShape.confidence;
    
    const recommendations: HaircutRecommendation[] = [];
    
    switch (faceShape) {
      case 'oval':
        recommendations.push(
          { id: '1', name: 'Classic Short Cut', description: 'Perfect for oval faces', confidence: confidence, category: 'short' },
          { id: '2', name: 'Textured Crop', description: 'Modern and versatile', confidence: confidence, category: 'short' },
          { id: '3', name: 'Side Part', description: 'Timeless and professional', confidence: confidence, category: 'medium' }
        );
        break;
      case 'round':
        recommendations.push(
          { id: '4', name: 'Pompadour', description: 'Adds height and structure', confidence: confidence, category: 'short' },
          { id: '5', name: 'Quiff', description: 'Modern and stylish', confidence: confidence, category: 'short' },
          { id: '6', name: 'Textured Top', description: 'Creates angles and definition', confidence: confidence, category: 'medium' }
        );
        break;
      case 'square':
        recommendations.push(
          { id: '7', name: 'Textured Crop', description: 'Softens strong jawline', confidence: confidence, category: 'short' },
          { id: '8', name: 'Messy Quiff', description: 'Adds texture and movement', confidence: confidence, category: 'short' },
          { id: '9', name: 'Side Swept', description: 'Elegant and balanced', confidence: confidence, category: 'medium' }
        );
        break;
      case 'heart':
        recommendations.push(
          { id: '10', name: 'Textured Crop', description: 'Balances wider forehead', confidence: confidence, category: 'short' },
          { id: '11', name: 'Side Part', description: 'Classic and refined', confidence: confidence, category: 'medium' },
          { id: '12', name: 'Swept Back', description: 'Modern and sophisticated', confidence: confidence, category: 'medium' }
        );
        break;
      default:
        recommendations.push(
          { id: '13', name: 'Classic Short Cut', description: 'Versatile and timeless', confidence: confidence, category: 'short' },
          { id: '14', name: 'Textured Crop', description: 'Modern and low maintenance', confidence: confidence, category: 'short' }
        );
    }
    
    return recommendations;
  }

  /**
   * Generate glasses recommendations based on face analysis
   */
  private generateGlassesRecommendations(faceAnalysis: FaceAnalysisResponse): any[] {
    const faceShape = faceAnalysis.faceShape.type.toLowerCase();
    const confidence = faceAnalysis.faceShape.confidence;
    
    const recommendations: any[] = [];
    
    switch (faceShape) {
      case 'oval':
        recommendations.push(
          { id: '1', name: 'Round Frames', type: 'round', color: 'Black', material: 'Acetate', description: 'Classic and versatile', confidence: confidence },
          { id: '2', name: 'Rectangular Frames', type: 'rectangular', color: 'Tortoise', material: 'Acetate', description: 'Professional and refined', confidence: confidence }
        );
        break;
      case 'round':
        recommendations.push(
          { id: '3', name: 'Angular Frames', type: 'rectangular', color: 'Black', material: 'Metal', description: 'Adds definition to round faces', confidence: confidence },
          { id: '4', name: 'Cat-Eye Frames', type: 'cat-eye', color: 'Tortoise', material: 'Acetate', description: 'Stylish and feminine', confidence: confidence }
        );
        break;
      case 'square':
        recommendations.push(
          { id: '5', name: 'Round Frames', type: 'round', color: 'Brown', material: 'Acetate', description: 'Softens strong features', confidence: confidence },
          { id: '6', name: 'Oval Frames', type: 'round', color: 'Black', material: 'Metal', description: 'Balanced and elegant', confidence: confidence }
        );
        break;
      case 'heart':
        recommendations.push(
          { id: '7', name: 'Bottom-Heavy Frames', type: 'rectangular', color: 'Tortoise', material: 'Acetate', description: 'Balances wider forehead', confidence: confidence },
          { id: '8', name: 'Rimless Frames', type: 'rectangular', color: 'Silver', material: 'Metal', description: 'Minimal and sophisticated', confidence: confidence }
        );
        break;
      default:
        recommendations.push(
          { id: '9', name: 'Classic Round Frames', type: 'round', color: 'Black', material: 'Acetate', description: 'Timeless and versatile', confidence: confidence }
        );
    }
    
    return recommendations;
  }

  /**
   * Generate clothing color recommendations based on face analysis
   */
  private generateClothingColorRecommendations(faceAnalysis: FaceAnalysisResponse): any[] {
    const skinTone = faceAnalysis.skinTone.type.toLowerCase();
    const confidence = faceAnalysis.skinTone.confidence;
    
    const recommendations: any[] = [];
    
    switch (skinTone) {
      case 'warm':
        recommendations.push(
          { id: '1', category: 'tops', colors: ['Cream', 'Camel', 'Warm White'], description: 'Warm tones complement your skin', confidence: confidence },
          { id: '2', category: 'bottoms', colors: ['Khaki', 'Brown', 'Olive'], description: 'Earth tones work well', confidence: confidence }
        );
        break;
      case 'cool':
        recommendations.push(
          { id: '3', category: 'tops', colors: ['Navy', 'Charcoal', 'Cool White'], description: 'Cool tones enhance your complexion', confidence: confidence },
          { id: '4', category: 'bottoms', colors: ['Navy', 'Charcoal', 'Slate'], description: 'Deep cool tones', confidence: confidence }
        );
        break;
      case 'neutral':
        recommendations.push(
          { id: '5', category: 'tops', colors: ['White', 'Gray', 'Navy'], description: 'Neutral tones work universally', confidence: confidence },
          { id: '6', category: 'bottoms', colors: ['Black', 'Gray', 'Navy'], description: 'Classic neutral colors', confidence: confidence }
        );
        break;
      default:
        recommendations.push(
          { id: '7', category: 'tops', colors: ['White', 'Black', 'Navy'], description: 'Classic colors that work for everyone', confidence: confidence },
          { id: '8', category: 'bottoms', colors: ['Black', 'Khaki', 'Navy'], description: 'Versatile and timeless', confidence: confidence }
        );
    }
    
    return recommendations;
  }

  /**
   * Get recommendations by face shape and hair type
   */
  getRecommendationsByType(faceShape: string, hairType: string): void {
    this.recommendationService.getRecommendationsByType(faceShape, hairType).subscribe({
      next: (response) => {
        console.log('Type-based recommendations:', response);
      },
      error: (error) => {
        console.error('Error getting type-based recommendations:', error);
        this.analysisError.set('Failed to get recommendations by type.');
      }
    });
  }

  /**
   * Get popular haircuts
   */
  getPopularHaircuts(): void {
    this.recommendationService.getPopularHaircuts().subscribe({
      next: (recommendations) => {
        console.log('Popular haircuts:', recommendations);
      },
      error: (error) => {
        console.error('Error getting popular haircuts:', error);
        this.analysisError.set('Failed to get popular haircuts.');
      }
    });
  }

  /**
   * Clear recommendations
   */
  clearRecommendations(): void {
    this.recommendationService.clearRecommendations();
    this.recommendations.set([]);
    this.analysisError.set(null);
    this.showResults.set(false);
    this.styleAnalysis.set(null);
    this.faceAnalysis.set(null);
    this.capturedImageUrl.set(null);
    this.apiResponse.set(null);
    this.additionalRecommendations.set(null);
  }

  /**
   * Try again - clear results and return to webcam view
   */
  tryAgain(): void {
    this.capturedImageUrl.set(null);
    this.apiResponse.set(null);
    this.additionalRecommendations.set(null);
    this.analysisError.set(null);
    this.isAnalyzing.set(false);
    this.isLoadingMoreRecommendations.set(false);
    
    // Ensure webcam is active
    if (!this.isWebcamActive()) {
      this.startWebcam();
    }
  }

  /**
   * Analyze image for specific type (haircut, glasses, clothing)
   */
  analyzeImageForType(canvas: HTMLCanvasElement, analysisType: 'haircut' | 'glasses' | 'clothing'): void {
    try {
      this.recommendationService.sendCanvasImageForAnalysis(
        canvas,
        analysisType,
        {
          style: 'casual',
          budget: 'medium'
        }
      ).subscribe({
        next: (response: ComprehensiveAnalysisResponse) => {
          console.log(`${analysisType} analysis received:`, response);
          this.analysisError.set(null);
          
          // Update style analysis with new data
          const currentAnalysis = this.styleAnalysis();
          if (currentAnalysis) {
            const updatedAnalysis: StyleAnalysis = {
              ...currentAnalysis,
              recommendations: {
                ...currentAnalysis.recommendations,
                ...(analysisType === 'haircut' && { haircuts: response.recommendations.haircuts }),
                ...(analysisType === 'glasses' && { glasses: response.recommendations.glasses }),
                ...(analysisType === 'clothing' && { clothingColors: response.recommendations.clothingColors })
              }
            };
            this.styleAnalysis.set(updatedAnalysis);
          }
        },
        error: (error) => {
          console.error(`Error getting ${analysisType} analysis:`, error);
          this.analysisError.set(`Failed to analyze ${analysisType}. Please try again.`);
        }
      });
    } catch (error) {
      console.error(`Error processing ${analysisType} analysis:`, error);
      this.analysisError.set(`Error processing ${analysisType} analysis. Please try again.`);
    }
  }

  /**
   * Upload image file for analysis
   */
  uploadImageFile(file: File): void {
    this.recommendationService.sendFileImageForAnalysis(
      file,
      'comprehensive',
      {
        style: 'casual',
        budget: 'medium'
      }
    ).subscribe({
      next: (response: ComprehensiveAnalysisResponse) => {
        console.log('File analysis received:', response);
        this.analysisError.set(null);
        
        const styleAnalysis: StyleAnalysis = {
          faceShape: response.analysis.faceShape.type,
          skinTone: response.analysis.skinTone.type,
          hairType: response.analysis.hairType.type,
          eyeColor: response.analysis.eyeColor.type,
          confidence: response.analysis.overallConfidence,
          recommendations: {
            haircuts: response.recommendations.haircuts,
            glasses: response.recommendations.glasses,
            clothingColors: response.recommendations.clothingColors
          }
        };
        
        this.styleAnalysis.set(styleAnalysis);
        this.showResults.set(true);
      },
      error: (error) => {
        console.error('Error analyzing uploaded file:', error);
        this.analysisError.set('Failed to analyze uploaded file. Please try again.');
      }
    });
  }

  downloadRecording(): void {
    const url = this.recordedVideoUrl();
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = 'webcam-recording.webm';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }

  clearRecording(): void {
    const url = this.recordedVideoUrl();
    if (url) {
      URL.revokeObjectURL(url);
    }
    this.recordedVideoUrl.set(null);
  }
} 