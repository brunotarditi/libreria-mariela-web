import { Component, input } from '@angular/core';

@Component({
  selector: 'app-pencil-loader',
  standalone: true,
  templateUrl: './pencil-loader.component.html',
  styleUrl: './pencil-loader.component.css'
})
export class PencilLoaderComponent {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly ariaLabel = input<string>('Cargando');
}
