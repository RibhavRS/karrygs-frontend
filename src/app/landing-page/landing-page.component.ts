import { Component, OnInit, ElementRef, ViewChild, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import * as THREE from 'three';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.scss'
})
export class LandingPageComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('threeContainer') threeContainer!: ElementRef;
  
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private animationId!: number;
  private dnaStrands: THREE.Group[] = [];
  private neuralNetwork: (THREE.Mesh | THREE.Line)[] = [];
  private time: number = 0;

  constructor(private router: Router) {}

  ngOnInit(): void {
    // Component initialization
  }

  ngAfterViewInit(): void {
    // Only initialize Three.js on the client side
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      this.initThreeJS();
      this.animate();
    }
  }

  ngOnDestroy(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.renderer && typeof window !== 'undefined') {
      this.renderer.dispose();
    }
  }

  private initThreeJS(): void {
    // Additional check for browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const container = this.threeContainer.nativeElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0a);

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    this.camera.position.z = 5;

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);

    // Create DNA helix strands
    this.createDNAStrands();
    
    // Create neural network connections
    this.createNeuralNetwork();

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);

    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    this.scene.add(directionalLight);

    // Handle window resize
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => this.onWindowResize());
    }
  }

  private createDNAStrands(): void {
    // Create multiple DNA helix strands
    for (let strand = 0; strand < 3; strand++) {
      const dnaGroup = new THREE.Group();
      const strandLength = 20;
      const radius = 2;
      const turns = 3;

      for (let i = 0; i < strandLength; i++) {
        const t = (i / strandLength) * turns * Math.PI * 2;
        const x = Math.cos(t) * radius;
        const y = (i / strandLength) * 10 - 5;
        const z = Math.sin(t) * radius;

        // Create base pairs
        const geometry = new THREE.SphereGeometry(0.1, 8, 8);
        const material = new THREE.MeshPhongMaterial({
          color: strand === 0 ? 0x00ffff : strand === 1 ? 0xff6b6b : 0x8b5cf6,
          transparent: true,
          opacity: 0.8
        });
        const sphere = new THREE.Mesh(geometry, material);
        sphere.position.set(x, y, z);
        dnaGroup.add(sphere);

        // Create connecting lines
        if (i > 0) {
          const lineGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(x, y, z),
            new THREE.Vector3(
              Math.cos(t - 0.2) * radius,
              y - 0.5,
              Math.sin(t - 0.2) * radius
            )
          ]);
          const lineMaterial = new THREE.LineBasicMaterial({
            color: strand === 0 ? 0x00ffff : strand === 1 ? 0xff6b6b : 0x8b5cf6,
            transparent: true,
            opacity: 0.5
          });
          const line = new THREE.Line(lineGeometry, lineMaterial);
          dnaGroup.add(line);
        }
      }

      dnaGroup.position.set(
        (strand - 1) * 8,
        0,
        (Math.random() - 0.5) * 10
      );
      this.dnaStrands.push(dnaGroup);
      this.scene.add(dnaGroup);
    }
  }

  private createNeuralNetwork(): void {
    // Create neural network nodes and connections
    const nodeCount = 15;
    const nodes: THREE.Mesh[] = [];
    const connections: THREE.Line[] = [];

    // Create nodes
    for (let i = 0; i < nodeCount; i++) {
      const geometry = new THREE.SphereGeometry(0.15, 8, 8);
      const material = new THREE.MeshPhongMaterial({
        color: i % 3 === 0 ? 0x00ffff : i % 3 === 1 ? 0xff6b6b : 0x8b5cf6,
        transparent: true,
        opacity: 0.9
      });
      const node = new THREE.Mesh(geometry, material);
      node.position.set(
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15
      );
      nodes.push(node);
      this.scene.add(node);
    }

    // Create connections between nearby nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const distance = nodes[i].position.distanceTo(nodes[j].position);
        if (distance < 8) {
          const lineGeometry = new THREE.BufferGeometry().setFromPoints([
            nodes[i].position,
            nodes[j].position
          ]);
          const lineMaterial = new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.3
          });
          const line = new THREE.Line(lineGeometry, lineMaterial);
          connections.push(line);
          this.scene.add(line);
        }
      }
    }

    this.neuralNetwork.push(...nodes, ...connections);
  }

  private animate(): void {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return;
    }
    
    this.animationId = requestAnimationFrame(() => this.animate());
    this.time += 0.01;

    // Animate DNA strands
    this.dnaStrands.forEach((strand, index) => {
      strand.rotation.y += 0.005;
      strand.position.y = Math.sin(this.time + index) * 2;
    });

    // Animate neural network
    this.neuralNetwork.forEach((item, index) => {
      if (item instanceof THREE.Mesh) {
        item.rotation.x += 0.01;
        item.rotation.y += 0.01;
        item.position.y += Math.sin(this.time + index) * 0.001;
      }
    });

    this.renderer.render(this.scene, this.camera);
  }

  private onWindowResize(): void {
    const container = this.threeContainer.nativeElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // Button click handlers
  onQuickAnalysis(): void {
    console.log('Quick face analysis requested');
    this.router.navigate(['/analysis']);
  }

  onRegister(): void {
    console.log('User registration requested');
    // For now, navigate to analysis page as placeholder
    // In a real app, this would navigate to a registration page
    this.router.navigate(['/analysis']);
  }
} 