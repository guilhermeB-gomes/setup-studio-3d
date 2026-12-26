# Setup Studio 3D — V3

Editor 3D interativo de um quarto gamer, com mesa, cadeira, monitores, PC, personalização RGB, câmera e movimentação de móveis. Inclui visualização de componentes, catálogo, verificações básicas de compatibilidade e preços simulados.

## Rodar no computador (Windows, Linux ou macOS)

1. Instale o Node.js 22 ou superior e abra esta pasta no VS Code.
2. No terminal, execute:
   ```bash
   npm run dev
   ```
3. Abra http://localhost:5173. Para encerrar, use Ctrl+C.

Não é necessário instalar dependências: Three.js e OrbitControls estão incluídos. O conteúdo está em `dist/` (HTML, CSS, JavaScript e bibliotecas). O modo WebGL depende da GPU/navegador; há fallback de renderização simplificada.

## Publicação e código

- Código original do site: `dist/app.js`, `dist/studio.js`, `dist/hardware.js`, `dist/style.css`, `dist/index.html`.
- Para GitHub Pages, publique o conteúdo de `dist/` como raiz do site (por exemplo, use um workflow de Pages que faça upload da pasta dist). Não publique dados pessoais junto ao código.
- A cópia hospedada original é [Setup Studio 3D](https://setup-studio-3d.boomingreed32.chatgpt.site), com acesso privado. O repositório GitHub é independente.
- Licença da biblioteca Three.js: `dist/vendor/three-LICENSE`.

O commit original recuperado está em ORIGEM.txt. Esta exportação acrescenta servidor local e documentação, sem alterar a versão hospedada.
