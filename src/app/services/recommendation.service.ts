import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, retry, tap, map } from 'rxjs/operators';

// Interfaces for type safety
export interface HaircutRecommendation {
  id: string;
  name: string;
  description: string;
  confidence: number;
  imageUrl?: string;
  category: string;
  faceShape?: string;
  hairType?: string;
}

export interface RecommendationRequest {
  imageData: string; // Base64 encoded image
  faceShape?: string;
  hairType?: string;
  preferences?: {
    length?: 'short' | 'medium' | 'long';
    style?: 'casual' | 'formal' | 'trendy' | 'classic';
    maintenance?: 'low' | 'medium' | 'high';
  };
}

export interface RecommendationResponse {
  recommendations: HaircutRecommendation[];
  analysis: {
    faceShape: string;
    hairType: string;
    confidence: number;
  };
  message?: string;
}

// New interfaces for comprehensive image analysis
export interface ImageAnalysisRequest {
  imageData: string; // Base64 encoded image
  analysisType: 'comprehensive' | 'haircut' | 'glasses' | 'clothing';
  preferences?: {
    faceShape?: string;
    skinTone?: string;
    hairType?: string;
    eyeColor?: string;
    style?: 'casual' | 'formal' | 'trendy' | 'classic';
    budget?: 'low' | 'medium' | 'high';
  };
}

export interface ComprehensiveAnalysisResponse {
  success: boolean;
  analysis: {
    faceShape: {
      type: string;
      confidence: number;
      description: string;
    };
    skinTone: {
      type: string;
      confidence: number;
      description: string;
    };
    hairType: {
      type: string;
      confidence: number;
      description: string;
    };
    eyeColor: {
      type: string;
      confidence: number;
      description: string;
    };
    overallConfidence: number;
  };
  recommendations: {
    haircuts: HaircutRecommendation[];
    glasses: GlassesRecommendation[];
    clothingColors: ClothingColorRecommendation[];
  };
  processingTime: number;
  message?: string;
}

export interface GlassesRecommendation {
  id: string;
  name: string;
  type: 'round' | 'square' | 'rectangular' | 'cat-eye' | 'aviator' | 'wayfarer';
  color: string;
  material: string;
  description: string;
  confidence: number;
  imageUrl?: string;
  price?: number;
  brand?: string;
}

export interface ClothingColorRecommendation {
  id: string;
  category: 'tops' | 'bottoms' | 'dresses' | 'outerwear' | 'accessories';
  colors: string[];
  description: string;
  confidence: number;
  season?: 'spring' | 'summer' | 'fall' | 'winter' | 'all';
  occasion?: 'casual' | 'business' | 'formal' | 'sporty';
}

export interface ImageUploadResponse {
  success: boolean;
  filename: string;
  content_type: string;
  size_bytes: number;
  width: number;
  height: number;
  mode: string;
  format: string;
  message?: string;
}

export interface AnalysisProgress {
  status: 'uploading' | 'processing' | 'analyzing' | 'complete' | 'error';
  progress: number;
  message: string;
  estimatedTime?: number;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: any;
}

export interface FaceAnalysisResponse {
  success: boolean;
  faceShape: {
    type: string;
    confidence: number;
    description: string;
  };
  skinTone: {
    type: string;
    confidence: number;
    description: string;
  };
  features: {
    eyes: string;
    nose: string;
    lips: string;
    jawline: string;
  };
  landmarks: {
    eyes: number[][];
    nose: number[][];
    mouth: number[][];
    face: number[][];
  };
  processingTime: number;
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class RecommendationService {
  private readonly baseUrl = 'https://karrygs-backend.onrender.com'; // Updated to your backend
  private readonly apiUrl = `${this.baseUrl}/api/recommendations`;
  
  // Behavior subjects for reactive state management
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new BehaviorSubject<ApiError | null>(null);
  private recommendationsSubject = new BehaviorSubject<HaircutRecommendation[]>([]);

  // Public observables
  public loading$ = this.loadingSubject.asObservable();
  public error$ = this.errorSubject.asObservable();
  public recommendations$ = this.recommendationsSubject.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Get haircut recommendations based on uploaded image
   */
  getRecommendations(request: RecommendationRequest): Observable<RecommendationResponse> {
    this.setLoading(true);
    this.clearError();

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });

    return this.http.post<RecommendationResponse>(this.apiUrl, request, { headers })
      .pipe(
        retry(1), // Retry once on failure
        tap(response => {
          this.setLoading(false);
          this.setRecommendations(response.recommendations);
          console.log('Recommendations received:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get recommendations by face shape and hair type
   */
  getRecommendationsByType(faceShape: string, hairType: string): Observable<RecommendationResponse> {
    this.setLoading(true);
    this.clearError();

    const params = new HttpParams()
      .set('faceShape', faceShape)
      .set('hairType', hairType);

    return this.http.get<RecommendationResponse>(`${this.apiUrl}/by-type`, { params })
      .pipe(
        retry(1),
        tap(response => {
          this.setLoading(false);
          this.setRecommendations(response.recommendations);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get popular haircuts
   */
  getPopularHaircuts(): Observable<HaircutRecommendation[]> {
    this.setLoading(true);
    this.clearError();

    return this.http.get<HaircutRecommendation[]>(`${this.apiUrl}/popular`)
      .pipe(
        retry(1),
        tap(recommendations => {
          this.setLoading(false);
          this.setRecommendations(recommendations);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get haircut details by ID
   */
  getHaircutDetails(id: string): Observable<HaircutRecommendation> {
    return this.http.get<HaircutRecommendation>(`${this.apiUrl}/${id}`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Save user preferences
   */
  savePreferences(preferences: any): Observable<any> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return this.http.post(`${this.baseUrl}/preferences`, preferences, { headers })
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Upload image for analysis
   */
  uploadImage(imageFile: File): Observable<{ imageUrl: string }> {
    this.setLoading(true);
    this.clearError();

    const formData = new FormData();
    formData.append('image', imageFile);

    return this.http.post<{ imageUrl: string }>(`${this.baseUrl}/upload`, formData)
      .pipe(
        retry(1),
        tap(response => {
          this.setLoading(false);
          console.log('Image uploaded successfully:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Send captured image to Python backend for comprehensive analysis
   */
  sendImageForAnalysis(
    imageData: string, 
    analysisType: 'comprehensive' | 'haircut' | 'glasses' | 'clothing' = 'comprehensive',
    preferences?: any
  ): Observable<ComprehensiveAnalysisResponse> {
    this.setLoading(true);
    this.clearError();

    const request: ImageAnalysisRequest = {
      imageData: imageData,
      analysisType: analysisType,
      preferences: preferences
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    });

    return this.http.post<ComprehensiveAnalysisResponse>(`${this.baseUrl}/analyze-image`, request, { headers })
      .pipe(
        retry(1),
        tap(response => {
          this.setLoading(false);
          console.log('Image analysis completed:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Upload image file to Python backend
   */
  uploadImageToBackend(imageFile: File): Observable<ImageUploadResponse> {
    this.setLoading(true);
    this.clearError();

    const formData = new FormData();
    formData.append('file', imageFile); // Changed from 'image' to 'file' to match your API

    return this.http.post<ImageUploadResponse>(`${this.baseUrl}/upload-image/`, formData)
      .pipe(
        retry(1),
        tap(response => {
          this.setLoading(false);
          console.log('Image uploaded to backend:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Analyze uploaded image by ID
   */
  analyzeImageById(imageId: string, analysisType: string = 'comprehensive'): Observable<ComprehensiveAnalysisResponse> {
    this.setLoading(true);
    this.clearError();

    const params = new HttpParams()
      .set('analysisType', analysisType);

    return this.http.post<ComprehensiveAnalysisResponse>(`${this.baseUrl}/analyze/${imageId}`, {}, { params })
      .pipe(
        retry(1),
        tap(response => {
          this.setLoading(false);
          console.log('Image analysis by ID completed:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get analysis progress for long-running operations
   */
  getAnalysisProgress(taskId: string): Observable<AnalysisProgress> {
    return this.http.get<AnalysisProgress>(`${this.baseUrl}/analysis-progress/${taskId}`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Send canvas image data to Python backend
   */
  sendCanvasImageForAnalysis(
    canvas: HTMLCanvasElement,
    analysisType: 'comprehensive' | 'haircut' | 'glasses' | 'clothing' = 'comprehensive',
    preferences?: any
  ): Observable<ComprehensiveAnalysisResponse> {
    const imageData = this.convertCanvasToBase64(canvas);
    return this.sendImageForAnalysis(imageData, analysisType, preferences);
  }

  /**
   * Send file image data to Python backend
   */
  sendFileImageForAnalysis(
    file: File,
    analysisType: 'comprehensive' | 'haircut' | 'glasses' | 'clothing' = 'comprehensive',
    preferences?: any
  ): Observable<ComprehensiveAnalysisResponse> {
    return new Observable(observer => {
      this.convertImageToBase64(file).then(base64Data => {
        this.sendImageForAnalysis(base64Data, analysisType, preferences).subscribe({
          next: (response) => observer.next(response),
          error: (error) => observer.error(error),
          complete: () => observer.complete()
        });
      }).catch(error => {
        observer.error(error);
      });
    });
  }

  /**
   * Batch upload multiple images
   */
  uploadMultipleImages(files: File[]): Observable<ImageUploadResponse[]> {
    this.setLoading(true);
    this.clearError();

    const formData = new FormData();
    files.forEach((file, index) => {
      formData.append(`image_${index}`, file);
    });
    formData.append('count', files.length.toString());

    return this.http.post<ImageUploadResponse[]>(`${this.baseUrl}/upload-multiple`, formData)
      .pipe(
        retry(1),
        tap(response => {
          this.setLoading(false);
          console.log('Multiple images uploaded:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get image analysis history
   */
  getImageAnalysisHistory(): Observable<ComprehensiveAnalysisResponse[]> {
    return this.http.get<ComprehensiveAnalysisResponse[]>(`${this.baseUrl}/analysis-history`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Delete uploaded image from backend
   */
  deleteUploadedImage(imageId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/delete-image/${imageId}`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get image analysis by image ID
   */
  getImageAnalysisById(imageId: string): Observable<ComprehensiveAnalysisResponse> {
    return this.http.get<ComprehensiveAnalysisResponse>(`${this.baseUrl}/analysis/${imageId}`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Update analysis preferences for existing image
   */
  updateAnalysisPreferences(
    imageId: string, 
    preferences: any
  ): Observable<ComprehensiveAnalysisResponse> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    return this.http.put<ComprehensiveAnalysisResponse>(
      `${this.baseUrl}/update-preferences/${imageId}`, 
      preferences, 
      { headers }
    )
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Export analysis results to PDF
   */
  exportAnalysisToPDF(imageId: string): Observable<{ pdfUrl: string; success: boolean }> {
    return this.http.get<{ pdfUrl: string; success: boolean }>(`${this.baseUrl}/export-pdf/${imageId}`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get analysis statistics
   */
  getAnalysisStats(): Observable<{
    totalAnalyses: number;
    averageConfidence: number;
    mostCommonFaceShape: string;
    processingTime: number;
  }> {
    return this.http.get<{
      totalAnalyses: number;
      averageConfidence: number;
      mostCommonFaceShape: string;
      processingTime: number;
    }>(`${this.baseUrl}/analysis-stats`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Get user's recommendation history
   */
  getRecommendationHistory(): Observable<RecommendationResponse[]> {
    return this.http.get<RecommendationResponse[]>(`${this.baseUrl}/history`)
      .pipe(
        retry(1),
        catchError(this.handleError.bind(this))
      );
  }

  /**
   * Clear current recommendations
   */
  clearRecommendations(): void {
    this.recommendationsSubject.next([]);
    this.clearError();
  }

  /**
   * Convert image to base64 for API requests
   */
  convertImageToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:image/jpeg;base64, prefix if present
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  /**
   * Convert canvas to base64
   */
  convertCanvasToBase64(canvas: HTMLCanvasElement): string {
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  }

  // Private helper methods for state management
  private setLoading(loading: boolean): void {
    this.loadingSubject.next(loading);
  }

  private setRecommendations(recommendations: HaircutRecommendation[]): void {
    this.recommendationsSubject.next(recommendations);
  }

  private setError(error: ApiError): void {
    this.errorSubject.next(error);
    this.setLoading(false);
  }

  private clearError(): void {
    this.errorSubject.next(null);
  }

  /**
   * Handle HTTP errors
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    this.setLoading(false);
    
    let errorMessage: string;
    let errorCode: string | undefined;

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = `Client Error: ${error.error.message}`;
      errorCode = 'CLIENT_ERROR';
    } else {
      // Server-side error
      errorMessage = error.error?.message || `Server Error: ${error.status} ${error.statusText}`;
      errorCode = error.error?.code || `HTTP_${error.status}`;
    }

    const apiError: ApiError = {
      message: errorMessage,
      code: errorCode,
      details: error.error
    };

    this.setError(apiError);
    console.error('API Error:', apiError);
    
    return throwError(() => apiError);
  }

  /**
   * Check if service is ready (backend connectivity)
   */
  checkConnectivity(): Observable<boolean> {
    return this.http.get(`${this.baseUrl}/api/status`, { responseType: 'text' })
      .pipe(
        map(() => true),
        catchError(() => {
          console.warn('Backend service not available');
          return throwError(() => false);
        })
      );
  }

  /**
   * Analyze face from image file
   * Sends image file to Python backend for face analysis
   */
  analyzeFace(imageFile: File): Observable<FaceAnalysisResponse> {
    this.setLoading(true);
    this.clearError();

    const formData = new FormData();
    formData.append('image', imageFile);

    const headers = new HttpHeaders({
      'Accept': 'application/json'
      // Note: Don't set Content-Type for FormData, let browser set it with boundary
    });

    return this.http.post<FaceAnalysisResponse>('http://localhost:8000/analyze-face', formData, { headers })
      .pipe(
        retry(1), // Retry once on failure
        tap(response => {
          this.setLoading(false);
          console.log('Face analysis response:', response);
        }),
        catchError(this.handleError.bind(this))
      );
  }
} 