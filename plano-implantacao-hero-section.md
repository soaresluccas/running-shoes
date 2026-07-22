# Plano de Implantação — Hero Section com Vídeo Scroll-Scrubbed

## Objetivo

Construir a hero section de uma landing page de tênis de corrida (referência: `preview__1_.webp` / STRYDE) onde:

1. Um **loader** cobre a tela enquanto o vídeo de fundo (`video_final.mp4`) é totalmente carregado.
2. Assim que o vídeo está pronto, o loader some e a reprodução do vídeo passa a ser **controlada pelo scroll** (scrub), não autoplay livre.
3. Quando o scroll chega ao fim do trecho reservado para o vídeo, o **último frame trava na tela** e só então aparece o conteúdo textual da hero (header, headline, preço, descrição, CTA, cards laterais).
4. As seções abaixo da hero ficam **fora de escopo** neste momento — apenas garantir que o handoff de scroll para elas seja limpo.

## Dados técnicos do asset (já verificados)

- `video_final.mp4`: H.264, 1920×1152, 30fps, **5.03s** (~151 frames), ~10,9MB, sem necessidade de áudio.
- 10,9MB é pesado para um vídeo de fundo que precisa ser buscado por inteiro antes de iniciar o scrub → **precisa de reencode/otimização** antes de ir pra produção (ver Fase 0).
- Imagem de referência confirma layout: header fixo (logo + nav + menu), headline em duas linhas caixa-alta, preço, parágrafo curto, e um bloco lateral (thumbnails + card "Shop Now") no canto inferior direito.

---

## Stack assumida

React (Next.js) + TypeScript + GSAP (`ScrollTrigger`) + Tailwind. Os princípios abaixo são adaptáveis a vanilla JS/HTML, mas o plano assume esse stack por ser o padrão do restante do projeto. **Assumindo esse ponto — avisar se a landing usa outro stack.**

Dependências novas:
- `gsap` (com plugin `ScrollTrigger`)
- Opcional: `lenis` (smooth scroll) — recomendado porque o scrub de vídeo fica muito mais previsível com scroll suavizado do que com o scroll nativo do navegador, que é "granulado" em trackpads/rodinhas.

---

## Fase 0 — Preparação de assets

**Objetivo:** ter os arquivos de vídeo prontos para consumo eficiente antes de qualquer código.

- Reencodar `video_final.mp4` com bitrate mais baixo (CRF ~23-28, sem áudio, `-movflags +faststart`) mirando **2-4MB** finais sem perda perceptível de qualidade.
- Gerar uma versão `.webm` (VP9/AV1) como fonte alternativa (`<source>`), pois pesa menos e tem suporte amplo.
- Extrair o **primeiro frame** como imagem estática (`poster.jpg/webp`) — usada como fundo do loader e como `poster` do `<video>`, evitando qualquer flash de tela em branco antes do fetch iniciar.
- Confirmar que o vídeo é "seekable" (keyframes bem distribuídos) — reencode com `-g 15` (GOP curto) ajuda a reduzir stutter ao definir `currentTime` arbitrariamente durante o scrub.

**Critério de conclusão:** vídeo final ≤ ~4MB, poster gerado, testado localmente que dá pra fazer seek em qualquer ponto sem travar.

---

## Fase 1 — Estrutura base + Preloader

**Objetivo:** montar o esqueleto visual do loader e travar a página nesse estado inicial.

- Componente `<HeroPreloader />`: overlay `fixed inset-0 z-[999]`, fundo = poster/cor sólida da paleta (azul do céu / vermelho da pista), com uma animação de loading (spinner, contador %, ou barra) — usar a paleta identificada no JSON de referência (`#1976D2`, `#E62828`, `#111111`, `#FFFFFF`) para já nascer consistente com a arte.
- **Scroll bloqueado** enquanto o preloader estiver ativo: `document.body.style.overflow = 'hidden'` (ou `lenis.stop()` se usar Lenis). Isso evita que o usuário role a página e "veja" o vídeo carregando pela metade ou pule direto pro conteúdo que ainda não existe.
- O `<video>` real fica montado no DOM por trás do preloader, mas invisível (`opacity: 0` / `visibility: hidden`), já recebendo o carregamento.

**Critério de conclusão:** ao abrir a página, aparece só o loader; scroll não funciona; nada pisca por trás.

---

## Fase 2 — Carregamento do vídeo com progresso real

**Objetivo:** garantir que o vídeo esteja **inteiramente bufferizado** antes de liberar o scrub — não dá pra confiar em streaming progressivo quando o usuário pode "pular" para qualquer ponto do vídeo via scroll.

- Buscar o vídeo via `fetch()` lendo o `ReadableStream` manualmente para calcular progresso real (`bytes recebidos / Content-Length`), em vez de confiar só no evento `progress` do `<video>` (que é impreciso para esse caso de uso).
- Alimentar a % lida no `<HeroPreloader />` (contador ou barra de progresso).
- Ao terminar o download, montar um `Blob` → `URL.createObjectURL(blob)` → atribuir ao `video.src`. Isso garante seek instantâneo em qualquer frame (sem depender de range requests do servidor).
- Aguardar o evento `loadedmetadata` (ou `canplaythrough`) antes de considerar "pronto".
- Fallback: se o `fetch` com stream não for suportado ou falhar, cair para o comportamento padrão do `<video preload="auto">` e usar o evento `canplaythrough` como critério de pronto (progresso vira indeterminado nesse caso).

**Critério de conclusão:** `HeroPreloader` chega a 100% só quando o vídeo está de fato pronto para seek instantâneo.

---

## Fase 3 — Vídeo controlado pelo scroll (GSAP ScrollTrigger)

**Objetivo:** transformar o vídeo em um "scrubber" — o scroll dita qual frame é exibido.

- Estrutura de scroll: uma seção "trilho" com altura maior que a viewport (ex.: `height: 400vh`), contendo internamente um elemento `pinned` (`position: sticky` ou `ScrollTrigger` com `pin: true`) que ocupa `100vh` com o `<video>` de fundo.
- `ScrollTrigger` com `scrub: true` (ou `scrub: 0.5` para um leve delay suavizado) mapeando o progresso do scroll (`0 → 1`) para `video.currentTime` (`0 → video.duration`):
  ```js
  gsap.to(videoRef.current, {
    currentTime: video.duration,
    ease: "none",
    scrollTrigger: {
      trigger: trilhoRef.current,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      pin: pinnedRef.current,
    },
  });
  ```
- Throttle/otimização: no Safari/iOS, updates muito frequentes de `currentTime` custam caro — usar `scrub: 0.3~0.5` (em vez de `true` puro) já suaviza e reduz a taxa de updates.
- `video.muted = true` e atributo `playsinline` são obrigatórios para permitir manipulação programática em iOS.

**Critério de conclusão:** rolar a página faz o vídeo avançar/retroceder frame a frame de forma fluida, sem play automático "livre".

---

## Fase 4 — Trava no último frame + reveal do conteúdo da hero

**Objetivo:** ao final do trecho de scroll do vídeo, o frame final fica fixo e o conteúdo (header, headline, preço, descrição, CTA, cards) aparece.

- No mesmo `ScrollTrigger` da Fase 3, usar `onLeave` (progress chegou a 1, scrollando pra baixo) para:
  1. Fixar `video.currentTime = video.duration - 0.01` (evita bug comum de frame preto/primeiro-frame no exato fim em alguns browsers).
  2. Disparar uma segunda timeline GSAP (independente, sem scrub) que anima entrada do conteúdo textual — stagger em header → headline → preço/descrição → CTA/cards, replicando a composição do `preview__1_.webp`.
- Usar `onEnterBack` para **reverter** essa timeline (esconder o conteúdo) caso o usuário role pra cima e volte a "sair" do frame final — evita conteúdo sobreposto enquanto o vídeo está sendo escrubado de volta.
- Nesse ponto o "trilho" de scroll do vídeo termina e o scroll normal da página assume (próximas seções, fora de escopo agora).

**Critério de conclusão:** ao chegar no fim do scroll da hero, vídeo trava no último frame e o conteúdo textual entra em sequência; ao subir de novo, o conteúdo some antes do vídeo recomeçar a "voltar".

---

## Fase 5 — Edge cases e responsividade

- **`prefers-reduced-motion`:** se ativado, pular todo o mecanismo de scrub — mostrar o vídeo em loop autoplay simples (ou só o poster) e o conteúdo textual já visível, sem pin nem scroll-lock.
- **Mobile:** scrubbing de vídeo via `currentTime` é pesado em iOS Safari e o pin de 400vh consome bastante "scroll budget" em telas pequenas. Decisão a validar: usar uma versão mais curta do trilho de scroll no mobile, ou desativar o scrub e usar autoplay em loop com o conteúdo aparecendo direto após o loading.
- **Erro de carregamento do vídeo:** timeout de segurança no preloader (ex.: 15s) — se o fetch falhar/travar, liberar o scroll mesmo assim mostrando o poster estático + conteúdo, para não travar o usuário numa tela de loading infinita.
- **Resize:** `ScrollTrigger.refresh()` no resize para recalcular `start`/`end` do pin quando a viewport mudar.

---

## Fase 6 — Critérios de aceite (QA)

- [ ] Nenhum flash de conteúdo/vídeo cru antes do loader cobrir a tela.
- [ ] Scroll fica bloqueado até o vídeo estar 100% carregado.
- [ ] Scroll da hero controla o vídeo frame a frame, para trás e para frente, sem travar.
- [ ] Ao final do trecho de vídeo, ele trava no último frame antes do conteúdo aparecer.
- [ ] Conteúdo textual só aparece depois do vídeo travado — nunca por cima do vídeo em movimento.
- [ ] Reduced motion e fallback de erro de rede testados manualmente.
- [ ] Testado em pelo menos: Chrome desktop, Safari desktop, Safari iOS, Chrome Android.

---

## Fora de escopo (para depois)

- Seções abaixo da hero (feed de produtos, "in stock", etc.) — só garantir handoff de scroll limpo ao final da Fase 4.
- Otimização de imagens dos cards laterais (thumbnails do bloco "Shop Now").
- Copy final / textos definitivos do headline e descrição.
