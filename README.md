# 🧶 Crochet Pattern Editor

App móvil para convertir patrones de crochet dibujados a mano en diagramas editables con colores.

## Deploy en Vercel (paso a paso)

### 1. Subir a GitHub

```bash
cd crochet-app
git init
git add .
git commit -m "Initial commit"
```

Creá un repo en github.com y luego:

```bash
git remote add origin https://github.com/TU_USUARIO/crochet-app.git
git push -u origin main
```

### 2. Importar en Vercel

1. Entrá a **vercel.com** e iniciá sesión (podés usar tu cuenta de GitHub)
2. Hacé clic en **"Add New Project"**
3. Importá el repo que acabás de crear
4. En la sección **"Environment Variables"** agregá:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** tu API key de Anthropic (conseguila en console.anthropic.com)
5. Hacé clic en **Deploy**

### 3. ¡Listo!

Vercel te dará una URL pública tipo `tu-proyecto.vercel.app` que podés abrir desde el celular.

## Desarrollo local

```bash
npm install
cp .env.example .env.local
# Editá .env.local y pegá tu ANTHROPIC_API_KEY
npm run dev
```

Abrí http://localhost:3000

## Estructura del proyecto

```
app/
  page.tsx          # Pantalla de inicio - subir imagen
  editor/page.tsx   # Editor de patrón con colores
  api/analyze/      # API route que llama a Claude
  layout.tsx        # Layout global
lib/
  types.ts          # Tipos y constantes compartidas
```

## Funciones

- 📷 Subir foto del patrón dibujado a mano
- 🤖 IA analiza y detecta puntos de crochet
- 🎨 Colorear puntos individualmente con toque
- 🔄 Colorear vueltas enteras de un golpe
- 📖 Leyenda de símbolos
- ⬇ Exportar como PNG
