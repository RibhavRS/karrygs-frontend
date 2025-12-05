import { Routes } from '@angular/router';
import { HomePageComponent } from './home-page/home-page.component';
import { RecommendationResultComponent } from './recommendation-result/recommendation-result.component';

export const routes: Routes = [
  { path: 'home', component: HomePageComponent },
  { path: 'results', component: RecommendationResultComponent },
  { path: '', component: HomePageComponent },
  { path: '**', redirectTo: '' }
];
