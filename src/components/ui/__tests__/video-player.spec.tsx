// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { VideoPlayer } from '../video-player';

describe('VideoPlayer — Acessibilidade e Renderização', () => {
  it('renderiza o player com o elemento de vídeo e atributos corretos', () => {
    const { container } = render(
      <VideoPlayer
        src="/api/media/teste.mp4"
        poster="/api/media/thumb.jpg"
        mimeType="video/mp4"
        title="Vídeo de Teste"
      />
    );

    const region = screen.getByRole('region', { name: /reprodutor de vídeo: vídeo de teste/i });
    expect(region).toBeInTheDocument();

    const video = container.querySelector('video');
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute('src', '/api/media/teste.mp4');
    expect(video).toHaveAttribute('poster', '/api/media/thumb.jpg');
    expect(video).toHaveAttribute('playsinline');
  });

  it('exibe o título do vídeo quando fornecido', () => {
    render(
      <VideoPlayer
        src="/api/media/teste.mp4"
        title="Praia de Cabo Branco"
      />
    );

    expect(screen.getByText('Praia de Cabo Branco')).toBeInTheDocument();
  });

  it('renderiza o botão central hero para início rápido', () => {
    render(<VideoPlayer src="/api/media/teste.mp4" />);

    const heroPlay = screen.getByLabelText('Reproduzir vídeo');
    expect(heroPlay).toBeInTheDocument();
  });

  it('possui barra de progresso (scrubber) acessível com atributos de slider', () => {
    render(<VideoPlayer src="/api/media/teste.mp4" />);

    const slider = screen.getByRole('slider', { name: 'Progresso do vídeo' });
    expect(slider).toBeInTheDocument();
    expect(slider).toHaveAttribute('aria-valuemin', '0');
    expect(slider).toHaveAttribute('aria-valuenow');
  });

  it('permite alternar o menu de velocidade de reprodução', () => {
    render(<VideoPlayer src="/api/media/teste.mp4" />);

    const speedBtn = screen.getByLabelText('Velocidade de reprodução');
    expect(speedBtn).toBeInTheDocument();
    expect(speedBtn).toHaveTextContent('1x');

    // Abre menu
    fireEvent.click(speedBtn);

    // Deve exibir as opções de velocidade
    expect(screen.getByText('0.5x')).toBeInTheDocument();
    expect(screen.getByText('1.0x (Normal)')).toBeInTheDocument();
    expect(screen.getByText('1.5x')).toBeInTheDocument();
    expect(screen.getByText('2x')).toBeInTheDocument();
  });

  it('permite alternar mudo clicando no botão de volume', () => {
    render(<VideoPlayer src="/api/media/teste.mp4" />);

    const muteBtn = screen.getByLabelText('Mutar (m)');
    expect(muteBtn).toBeInTheDocument();

    fireEvent.click(muteBtn);

    // Agora deve estar mutado
    expect(screen.getByLabelText('Desmutar (m)')).toBeInTheDocument();
  });

  it('suporta teclas de atalho acessíveis (Espaço para Play, M para mudo)', () => {
    const { container } = render(<VideoPlayer src="/api/media/teste.mp4" />);
    const region = container.querySelector('[role="region"]');
    expect(region).toBeInTheDocument();

    // Pressiona 'm' para mutar
    if (region) {
      fireEvent.keyDown(region, { key: 'm' });
      expect(screen.getByLabelText('Desmutar (m)')).toBeInTheDocument();
    }
  });

  it('suporta atalhos numéricos 0-9 para saltar na linha do tempo', () => {
    const { container } = render(<VideoPlayer src="/api/media/teste.mp4" />);
    const region = container.querySelector('[role="region"]');
    expect(region).toBeInTheDocument();

    if (region) {
      fireEvent.keyDown(region, { key: '5' });
      // Deve exibir feedback no HUD de 50%
      expect(screen.getByText('50%')).toBeInTheDocument();
    }
  });

  it('exibe tela de erro e botão de tentar novamente em caso de falha de carregamento', () => {
    const { container } = render(<VideoPlayer src="/api/media/invalido.mp4" />);
    const video = container.querySelector('video');
    expect(video).toBeInTheDocument();

    if (video) {
      fireEvent.error(video);
    }

    expect(screen.getByText(/não foi possível carregar ou reproduzir este vídeo/i)).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: /tentar novamente/i });
    expect(retryBtn).toBeInTheDocument();

    fireEvent.click(retryBtn);
    expect(screen.queryByText(/não foi possível carregar ou reproduzir este vídeo/i)).not.toBeInTheDocument();
  });
});
