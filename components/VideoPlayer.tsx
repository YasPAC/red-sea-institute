'use client';
import MuxPlayer from '@mux/mux-player-react';

export default function VideoPlayer({ playbackId, title }: { playbackId: string; title: string }) {
  return (
    <MuxPlayer playbackId={playbackId} metadata={{ video_title: title }} accentColor="#D45A1F"
      poster={`https://image.mux.com/${playbackId}/thumbnail.jpg?width=1280`} style={{ aspectRatio: '16/9', width: '100%', display: 'block' }} />
  );
}
