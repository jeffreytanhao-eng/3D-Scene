<script setup lang="ts">
import { locale, t } from '@/i18n'
import { HOME_SECTIONS, type BiText } from '@/data/sections'

const txt = (value: BiText): string => (locale.value === 'en' ? value.en : value.zh)
</script>

<template>
  <main class="home">
    <div class="backdrop" aria-hidden="true" />

    <section class="hero">
      <h1 class="hero-title">
        <span class="title-prefix">3D</span>
        <span class="title-main">{{ t('app.titleMain') }}</span>
      </h1>
      <p class="hero-tagline">{{ t('app.tagline') }}</p>
      <RouterLink to="/showroom" class="hall-entry">
        <span class="hall-entry-icon" aria-hidden="true">◈</span>
        <span class="hall-entry-text">
          <strong>{{ t('hall.entryTitle') }}</strong>
          <small>{{ t('hall.entryDesc') }}</small>
        </span>
        <span class="hall-entry-action">{{ t('hall.entryAction') }} <i aria-hidden="true">→</i></span>
      </RouterLink>
    </section>

    <div class="sections">
      <section
        v-for="section in HOME_SECTIONS"
        :id="section.id"
        :key="section.id"
        class="section"
        :style="{ '--section-accent': section.accent }"
      >
        <header class="section-head">
          <span class="section-index">{{ section.index }}</span>
          <div class="section-heading">
            <h2>
              {{ txt(section.title) }}
              <span v-if="section.comingSoon" class="soon-chip">{{ t('app.placeholderBadge') }}</span>
            </h2>
            <p>{{ txt(section.tagline) }}</p>
          </div>
        </header>

        <div v-if="section.scenes.length" class="scene-grid">
          <RouterLink
            v-for="scene in section.scenes"
            :key="scene.id"
            :to="{ name: 'theater-scene', params: { id: scene.id } }"
            class="scene-card"
            :style="{ '--card-accent': scene.accent }"
          >
            <div class="card-media">
              <img :src="scene.poster" :alt="txt(scene.title)" loading="lazy" />
              <div class="card-shade" />
              <span class="card-play" aria-hidden="true">▶</span>
            </div>
            <div class="card-body">
              <h3>{{ txt(scene.title) }}</h3>
              <p class="card-sub">{{ txt(scene.subtitle) }}</p>
              <p class="card-meta">{{ txt(scene.meta) }}</p>
            </div>
          </RouterLink>
        </div>

        <div v-else class="placeholder-bar" aria-disabled="true">
          <span>{{ t('app.comingSoon') }}</span>
          <small>{{ t('app.comingSoonDesc') }}</small>
        </div>
      </section>

      <footer class="footer">
        <p>{{ t('app.footer') }}</p>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.home {
  position: absolute;
  inset: 0;
  overflow-x: hidden;
  overflow-y: auto;
  background: #06080f;
  scroll-behavior: smooth;
}
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 50% -12%, rgba(42, 88, 160, .34), transparent 58%),
    linear-gradient(180deg, #070b13 0%, #06080f 60%);
}

.hero {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  padding: 110px 20px 56px;
  text-align: center;
}
.hero-title {
  display: flex;
  align-items: baseline;
  gap: clamp(10px, 2vw, 22px);
  margin: 0;
  line-height: 1;
  font-weight: 600;
}
.title-prefix {
  background: linear-gradient(180deg, #e8f4ff 0%, #6db6ff 58%, #2f7be0 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-size: clamp(60px, 9vw, 122px);
  font-family: 'Arial Black', 'Segoe UI', sans-serif;
  letter-spacing: -.04em;
}
.title-main {
  color: #f4f8ff;
  font-size: clamp(42px, 6.8vw, 92px);
  letter-spacing: .08em;
}
.hero-tagline {
  max-width: 620px;
  margin: 24px 0 0;
  color: #a9b9cf;
  font-size: clamp(14px, 1.5vw, 17px);
  line-height: 1.7;
  letter-spacing: .05em;
}
.hall-entry {
  display: flex;
  align-items: center;
  gap: 14px;
  width: min(660px, 100%);
  margin-top: 30px;
  padding: 14px 18px;
  border: 1px solid rgba(126, 186, 255, .26);
  border-radius: 14px;
  background: linear-gradient(120deg, rgba(20, 32, 54, .72), rgba(9, 14, 24, .72));
  text-align: left;
  transition: border-color .24s, transform .24s, background .24s;
}
.hall-entry:hover {
  transform: translateY(-2px);
  border-color: rgba(126, 186, 255, .62);
  background: linear-gradient(120deg, rgba(26, 42, 70, .82), rgba(10, 16, 28, .78));
}
.hall-entry-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border: 1px solid rgba(126, 186, 255, .4);
  border-radius: 11px;
  background: rgba(77, 163, 255, .12);
  color: #a9d2ff;
  font-size: 17px;
}
.hall-entry-text {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}
.hall-entry-text strong {
  color: #eef5ff;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: .08em;
}
.hall-entry-text small {
  color: #8ea3bd;
  font-size: 11.5px;
  line-height: 1.55;
}
.hall-entry-action {
  flex-shrink: 0;
  color: #9fcbff;
  font-size: 12px;
  letter-spacing: .04em;
  white-space: nowrap;
}
.hall-entry-action i {
  font-style: normal;
  transition: transform .24s;
  display: inline-block;
}
.hall-entry:hover .hall-entry-action i { transform: translateX(3px); }

.sections {
  position: relative;
  z-index: 1;
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: 0 clamp(18px, 4vw, 44px) 48px;
}
.section {
  padding: 44px 0 36px;
  border-top: 1px solid rgba(120, 155, 200, .12);
}
.section-head {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 24px;
}
.section-index {
  padding-top: 6px;
  color: var(--section-accent);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .14em;
  font-variant-numeric: tabular-nums;
}
.section-heading { flex: 1; min-width: 0; }
.section-heading h2 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin: 0;
  color: #f1f6fd;
  font-size: clamp(22px, 2.6vw, 30px);
  font-weight: 600;
  letter-spacing: .08em;
}
.soon-chip {
  padding: 3px 9px;
  border: 1px dashed rgba(150, 170, 200, .35);
  border-radius: 999px;
  color: #8fa1ba;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: .08em;
}
.section-heading p {
  margin: 8px 0 0;
  color: #8496ae;
  font-size: 13px;
  line-height: 1.65;
}

.scene-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(14px, 1.8vw, 20px);
}
.scene-card {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(120, 155, 200, .15);
  border-radius: 14px;
  background: #0c111c;
  transition: transform .26s ease, border-color .26s ease;
}
.scene-card:hover {
  transform: translateY(-4px);
  border-color: color-mix(in srgb, var(--card-accent) 60%, transparent);
}
.card-media {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #0a101b;
}
.card-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform .6s cubic-bezier(.2, .7, .2, 1), filter .4s;
  filter: saturate(.94) contrast(1.03);
}
.scene-card:hover .card-media img { transform: scale(1.05); filter: saturate(1.04) contrast(1.04); }
.card-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 55%, rgba(6, 9, 16, .55) 100%);
}
.card-play {
  position: absolute;
  right: 14px;
  bottom: 14px;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  padding-left: 3px;
  border: 1px solid rgba(255, 255, 255, .28);
  border-radius: 50%;
  background: rgba(6, 10, 18, .55);
  color: #fff;
  font-size: 11px;
  backdrop-filter: blur(6px);
  transition: transform .26s, background .26s;
}
.scene-card:hover .card-play {
  transform: scale(1.08);
  background: color-mix(in srgb, var(--card-accent) 55%, rgba(6, 10, 18, .7));
}
.card-body { padding: 16px 18px 18px; }
.card-body h3 {
  margin: 0;
  color: #f2f7ff;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: .04em;
}
.card-sub {
  margin: 6px 0 0;
  color: #9db0c9;
  font-size: 12.5px;
  line-height: 1.55;
}
.card-meta {
  margin: 12px 0 0;
  color: var(--card-accent);
  font-size: 11px;
  letter-spacing: .06em;
}

.placeholder-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  border: 1px dashed rgba(130, 155, 195, .2);
  border-radius: 12px;
  background: rgba(13, 19, 31, .4);
  color: #8b9db5;
  font-size: 13px;
  letter-spacing: .08em;
}
.placeholder-bar small {
  color: #62748c;
  font-size: 11.5px;
  letter-spacing: .02em;
}

.footer {
  padding: 30px 0 12px;
  border-top: 1px solid rgba(120, 155, 200, .12);
  color: #5f7189;
  font-size: 11px;
  text-align: center;
}
.footer p { margin: 0; }

@media (max-width: 960px) {
  .scene-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .scene-grid .scene-card:nth-child(3) { grid-column: span 2; }
  .scene-grid .scene-card:nth-child(3) .card-media { aspect-ratio: 21 / 9; }
}
@media (max-width: 700px) {
  .hero { min-height: 52vh; padding: 96px 18px 40px; }
  .hall-entry { flex-wrap: wrap; gap: 10px; padding: 12px 14px; margin-top: 24px; }
  .hall-entry-icon { width: 34px; height: 34px; font-size: 15px; }
  .hall-entry-text strong { font-size: 13px; }
  .hall-entry-action { padding-left: 44px; }
  .hero-title { flex-direction: column; align-items: center; gap: 4px; }
  .title-prefix { font-size: clamp(56px, 20vw, 88px); }
  .title-main { font-size: clamp(38px, 13vw, 56px); letter-spacing: .14em; }
  .section { padding: 34px 0 26px; }
  .section-head { gap: 10px; margin-bottom: 18px; }
  .scene-grid { grid-template-columns: minmax(0, 1fr); }
  .scene-grid .scene-card:nth-child(3) { grid-column: auto; }
  .scene-grid .scene-card:nth-child(3) .card-media { aspect-ratio: 16 / 9; }
  .placeholder-bar { flex-direction: column; align-items: flex-start; gap: 4px; padding: 14px 16px; }
}
</style>
