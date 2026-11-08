import adapter from '@sveltejs/adapter-static';

const config = {
  kit: {
    adapter: adapter({ fallback: 'index.html' }),
    alias: {
      $components: './src/lib/components',
      $contracts: './src/lib/contracts',
      $adapters: './src/lib/adapters',
      $styles: './src/lib/styles'
    }
  }
};

export default config;
