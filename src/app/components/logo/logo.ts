import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <img 
      [src]="logoPath" 
      [alt]="'TaskHub Logo'"
      [class]="sizeClass"
      class="taskhub-logo">
  `,
  styles: [`
    :host {
      display: inline-block;
      line-height: 0;
    }
    .taskhub-logo {
      display: block;
      height: auto;
      width: auto;
      max-width: 100%;
    }
    .logo-small {
      height: 40px;
      justify-items: center;
    }
    .logo-medium {
      height: 60px;
      justify-items: center;
    }
    .logo-large {
      height: 80px;
      justify-items: center;
    }
    .logo-xlarge {
      height: 150px;
      display: flex;
      justify-items: center;
    }
  `],
  standalone: true
})
export class Logo {
  @Input() size: 'small' | 'medium' | 'large' | 'xlarge' = 'medium';
  
  logoPath = '/taskhub-logo.png';
  
  get sizeClass(): string {
    return `logo-${this.size}`;
  }
}
