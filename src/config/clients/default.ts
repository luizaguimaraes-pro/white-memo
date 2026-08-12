// Tipagem base para qualquer contrato de cliente que for injetado no sistema
export interface BrandContract {
  id: string;
  name: string;
  theme: {
    primaryColor: string;    // Espera-se CSS variable ou hex/oklch
    secondaryColor: string;
    backgroundColor: string;
    textColor: string;
  };
  features: {
    enableBlog: boolean;
    enableGallery: boolean;
  };
}

// Fallback Padrão. Entra em ação quando um provisionamento falhar
// ou a variável de ambiente pedir por um cliente que não possui arquivo físico
export const defaultBrandContract: BrandContract = {
  id: 'base-fallback',
  name: 'White Memo Base',
  theme: {
    primaryColor: '#000000',
    secondaryColor: '#4b5563', // zinc-600
    backgroundColor: '#ffffff',
    textColor: '#1f2937', // gray-800
  },
  features: {
    enableBlog: false,
    enableGallery: false,
  },
};
