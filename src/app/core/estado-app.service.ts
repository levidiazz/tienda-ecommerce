import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class EstadoAppService {
  readonly sesionExpirada = signal(false);
  private readonly lentas = signal(0);
  readonly servidorDespertando = computed(() => this.lentas() > 0);
  readonly aviso = signal<{ tipo: 'exito' | 'error' | 'info'; texto: string } | null>(null);
  private temporizador?: ReturnType<typeof setTimeout>;

  peticionLenta(): void {
    this.lentas.update((n) => n + 1);
  }

  peticionLentaTermino(): void {
    this.lentas.update((n) => Math.max(0, n - 1));
  }

  avisar(tipo: 'exito' | 'error' | 'info', texto: string): void {
    clearTimeout(this.temporizador);
    this.aviso.set({ tipo, texto });
    this.temporizador = setTimeout(() => this.aviso.set(null), 4500);
  }
}
