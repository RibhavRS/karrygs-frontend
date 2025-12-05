import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HaircutRecommendation } from '../services/recommendation.service';

// Interfaces for comprehensive style recommendations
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

export interface StyleAnalysis {
  faceShape: string;
  skinTone: string;
  hairType: string;
  eyeColor: string;
  confidence: number;
  recommendations: {
    haircuts: HaircutRecommendation[];
    glasses: GlassesRecommendation[];
    clothingColors: ClothingColorRecommendation[];
  };
}

@Component({
  selector: 'app-recommendation-result',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './recommendation-result.component.html',
  styleUrl: './recommendation-result.component.scss'
})
export class RecommendationResultComponent implements OnInit {
  @Input() analysis: StyleAnalysis | null = null;
  @Input() loading = false;
  @Input() error: string | null = null;

  // User data
  userPhotoUrl = '';
  userName = '';
  userAge = 0;
  hairLength = '';
  wearsGlasses = false;

  // Active tab management
  activeTab = signal<'haircuts' | 'glasses' | 'clothing'>('haircuts');

  // Filter states
  selectedCategory = signal<string>('all');
  selectedConfidence = signal<number>(0);

  // Mock data for demonstration (replace with real API data)
  mockAnalysis: StyleAnalysis = {
    faceShape: 'oval',
    skinTone: 'warm',
    hairType: 'straight',
    eyeColor: 'brown',
    confidence: 0.85,
    recommendations: {
      haircuts: [
        {
          id: '1',
          name: 'Classic Side Part',
          description: 'A timeless side part that works well with your oval face shape and straight hair.',
          confidence: 0.92,
          category: 'classic',
          faceShape: 'oval',
          hairType: 'straight',
          imageUrl: 'https://example.com/side-part.jpg'
        },
        {
          id: '2',
          name: 'Textured Crop',
          description: 'Modern textured crop that adds volume and movement to your straight hair.',
          confidence: 0.88,
          category: 'modern',
          faceShape: 'oval',
          hairType: 'straight',
          imageUrl: 'https://example.com/textured-crop.jpg'
        },
        {
          id: '3',
          name: 'Swept Back Quiff',
          description: 'Elegant swept back style that complements your facial features perfectly.',
          confidence: 0.85,
          category: 'elegant',
          faceShape: 'oval',
          hairType: 'straight',
          imageUrl: 'https://example.com/quiff.jpg'
        }
      ],
      glasses: [
        {
          id: '1',
          name: 'Round Metal Frames',
          type: 'round',
          color: 'gold',
          material: 'metal',
          description: 'Classic round frames that soften your features and add sophistication.',
          confidence: 0.89,
          imageUrl: 'https://example.com/round-frames.jpg',
          price: 150,
          brand: 'Ray-Ban'
        },
        {
          id: '2',
          name: 'Rectangular Tortoise Shell',
          type: 'rectangular',
          color: 'tortoise',
          material: 'acetate',
          description: 'Professional rectangular frames that complement your face shape.',
          confidence: 0.86,
          imageUrl: 'https://example.com/rectangular-frames.jpg',
          price: 120,
          brand: 'Warby Parker'
        },
        {
          id: '3',
          name: 'Cat-Eye Frames',
          type: 'cat-eye',
          color: 'black',
          material: 'acetate',
          description: 'Stylish cat-eye frames that add a modern touch to your look.',
          confidence: 0.82,
          imageUrl: 'https://example.com/cat-eye.jpg',
          price: 95,
          brand: 'Oliver Peoples'
        }
      ],
      clothingColors: [
        {
          id: '1',
          category: 'tops',
          colors: ['navy blue', 'forest green', 'burgundy', 'cream'],
          description: 'Rich, warm colors that complement your skin tone and create a sophisticated look.',
          confidence: 0.91,
          season: 'fall',
          occasion: 'business'
        },
        {
          id: '2',
          category: 'bottoms',
          colors: ['charcoal gray', 'olive green', 'dark brown', 'black'],
          description: 'Neutral bottoms that provide a solid foundation for your wardrobe.',
          confidence: 0.88,
          season: 'all',
          occasion: 'casual'
        },
        {
          id: '3',
          category: 'accessories',
          colors: ['gold', 'copper', 'warm brown', 'cream'],
          description: 'Warm metallic and neutral accessories that enhance your natural coloring.',
          confidence: 0.85,
          season: 'all',
          occasion: 'casual'
        }
      ]
    }
  };

  ngOnInit(): void {
    // Load user data from localStorage
    this.loadUserData();
    
    // Use mock data if no analysis provided
    if (!this.analysis) {
      this.analysis = this.mockAnalysis;
    }
  }

  /**
   * Load user data from localStorage
   */
  private loadUserData(): void {
    // Load captured image
    const imageUrl = localStorage.getItem('capturedImageUrl');
    if (imageUrl) {
      this.userPhotoUrl = imageUrl;
    }

    // Load analysis data
    const analysisData = localStorage.getItem('analysisData');
    if (analysisData) {
      try {
        const data = JSON.parse(analysisData);
        
        // Set user details
        this.userName = 'User'; // Default name, could be from login form
        this.userAge = data.age || 25;
        this.hairLength = data.hairLength || 'Short';
        this.wearsGlasses = data.wearsGlasses || false;
        
        // Create StyleAnalysis object
        this.analysis = {
          faceShape: data.faceShape,
          skinTone: data.skinTone,
          hairType: data.hairType,
          eyeColor: data.eyeColor,
          confidence: 0.85,
          recommendations: data.recommendations
        };
      } catch (error) {
        console.error('Error parsing analysis data:', error);
        this.analysis = this.mockAnalysis;
      }
    }
  }

  /**
   * Set active tab
   */
  setActiveTab(tab: 'haircuts' | 'glasses' | 'clothing'): void {
    this.activeTab.set(tab);
  }

  /**
   * Filter recommendations by category
   */
  filterByCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  /**
   * Filter recommendations by confidence level
   */
  filterByConfidence(confidence: number): void {
    this.selectedConfidence.set(confidence);
  }

  /**
   * Handle category filter change event
   */
  onCategoryChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    if (target) {
      this.filterByCategory(target.value);
    }
  }

  /**
   * Handle confidence filter change event
   */
  onConfidenceChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    if (target) {
      this.filterByConfidence(+target.value);
    }
  }

  /**
   * Handle image error event - prevents infinite loop
   */
  onImageError(event: Event, fallbackSrc: string): void {
    const target = event.target as HTMLImageElement;
    if (!target) return;
    
    // Prevent infinite loop: if already trying to load fallback, stop trying
    const currentSrc = target.src || '';
    if (currentSrc.includes('placeholder-haircut.jpg') || 
        currentSrc.includes('placeholder-glasses.jpg') ||
        currentSrc === fallbackSrc) {
      // Use a data URI as final fallback to prevent infinite loop
      target.src = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'300\' height=\'300\'%3E%3Crect width=\'300\' height=\'300\' fill=\'%23f0f0f0\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' text-anchor=\'middle\' dy=\'.3em\' fill=\'%23999\' font-family=\'Arial\' font-size=\'14\'%3ENo Image%3C/text%3E%3C/svg%3E';
      // Remove error handler to prevent further attempts
      target.onerror = null;
      return;
    }
    
    // First attempt: try the fallback
    target.src = fallbackSrc;
  }

  /**
   * Get filtered haircuts
   */
  getFilteredHaircuts(): HaircutRecommendation[] {
    if (!this.analysis) return [];
    
    let filtered = this.analysis.recommendations.haircuts;
    
    if (this.selectedCategory() !== 'all') {
      filtered = filtered.filter(h => h.category === this.selectedCategory());
    }
    
    if (this.selectedConfidence() > 0) {
      filtered = filtered.filter(h => h.confidence >= this.selectedConfidence());
    }
    
    return filtered.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Get filtered glasses
   */
  getFilteredGlasses(): GlassesRecommendation[] {
    if (!this.analysis) return [];
    
    let filtered = this.analysis.recommendations.glasses;
    
    if (this.selectedCategory() !== 'all') {
      filtered = filtered.filter(g => g.type === this.selectedCategory());
    }
    
    if (this.selectedConfidence() > 0) {
      filtered = filtered.filter(g => g.confidence >= this.selectedConfidence());
    }
    
    return filtered.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Get filtered clothing colors
   */
  getFilteredClothingColors(): ClothingColorRecommendation[] {
    if (!this.analysis) return [];
    
    let filtered = this.analysis.recommendations.clothingColors;
    
    if (this.selectedCategory() !== 'all') {
      filtered = filtered.filter(c => c.category === this.selectedCategory());
    }
    
    if (this.selectedConfidence() > 0) {
      filtered = filtered.filter(c => c.confidence >= this.selectedConfidence());
    }
    
    return filtered.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Get confidence percentage
   */
  getConfidencePercentage(confidence: number): string {
    return `${(confidence * 100).toFixed(0)}%`;
  }

  /**
   * Get face shape description
   */
  getFaceShapeDescription(faceShape: string): string {
    const descriptions: { [key: string]: string } = {
      'oval': 'Balanced proportions with gently rounded jawline',
      'round': 'Soft, curved features with equal width and length',
      'square': 'Strong, angular features with defined jawline',
      'heart': 'Wider forehead with pointed chin',
      'diamond': 'Angular features with narrow forehead and chin',
      'oblong': 'Longer face with straight sides'
    };
    return descriptions[faceShape] || faceShape;
  }

  /**
   * Get skin tone description
   */
  getSkinToneDescription(skinTone: string): string {
    const descriptions: { [key: string]: string } = {
      'warm': 'Golden undertones, looks great in warm colors',
      'cool': 'Pink undertones, looks great in cool colors',
      'neutral': 'Balanced undertones, can wear most colors',
      'olive': 'Green undertones, looks great in earthy tones'
    };
    return descriptions[skinTone] || skinTone;
  }

  /**
   * Format price
   */
  formatPrice(price: number): string {
    return `$${price.toFixed(2)}`;
  }

  /**
   * Get color swatch style
   */
  getColorSwatchStyle(color: string): any {
    const colorMap: { [key: string]: string } = {
      'navy blue': '#000080',
      'forest green': '#228B22',
      'burgundy': '#800020',
      'cream': '#FFFDD0',
      'charcoal gray': '#36454F',
      'olive green': '#808000',
      'dark brown': '#654321',
      'black': '#000000',
      'gold': '#FFD700',
      'copper': '#B87333',
      'warm brown': '#8B4513'
    };
    
    return {
      'background-color': colorMap[color] || color,
      'border': colorMap[color] ? '1px solid #ddd' : 'none'
    };
  }

  /**
   * Save recommendations to local storage
   */
  saveRecommendations(): void {
    if (this.analysis) {
      const savedData = {
        timestamp: new Date().toISOString(),
        analysis: this.analysis
      };
      localStorage.setItem('savedRecommendations', JSON.stringify(savedData));
      alert('Recommendations saved successfully!');
    }
  }

  /**
   * Share recommendations
   */
  shareRecommendations(): void {
    if (navigator.share && this.analysis) {
      const shareData = {
        title: 'My Style Recommendations',
        text: `Check out my personalized style recommendations! Face shape: ${this.analysis.faceShape}, Skin tone: ${this.analysis.skinTone}`,
        url: window.location.href
      };
      navigator.share(shareData);
    } else {
      // Fallback for browsers that don't support Web Share API
      const url = window.location.href;
      navigator.clipboard.writeText(url);
      alert('Link copied to clipboard!');
    }
  }

  /**
   * Print recommendations
   */
  printRecommendations(): void {
    window.print();
  }

  /**
   * Retry analysis
   */
  retry(): void {
    // Emit event to parent component to retry
    // This would typically be handled by the parent component
    console.log('Retrying analysis...');
  }
} 