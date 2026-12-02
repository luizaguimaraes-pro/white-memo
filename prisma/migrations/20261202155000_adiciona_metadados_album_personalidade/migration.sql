-- Adiciona campos de metadados (evento, localização, data, pessoas e direitos autorais) às fotos do Álbum Pessoal de Personalidades
ALTER TABLE "PersonAlbumImage"
  ADD COLUMN IF NOT EXISTS "event" TEXT,
  ADD COLUMN IF NOT EXISTS "locationState" TEXT,
  ADD COLUMN IF NOT EXISTS "locationCity" TEXT,
  ADD COLUMN IF NOT EXISTS "dateText" TEXT,
  ADD COLUMN IF NOT EXISTS "peopleText" TEXT,
  ADD COLUMN IF NOT EXISTS "rights" TEXT;
