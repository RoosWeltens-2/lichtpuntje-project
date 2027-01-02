<script setup>
const emit = defineEmits(['start']);
</script>

<template>
  <section class="startscherm">
    <p class="datum">
      <span class="lichtpunt" aria-hidden="true"></span>
      Complimentendag · 1 maart
    </p>

    <h1 class="titel">
      Lichtpuntjes
      <svg class="streepjes" viewBox="0 0 114 90" aria-hidden="true">
        <path d="M18 9L8 42M76 24L47 56M106 65L69 82" />
      </svg>
    </h1>

    <p class="slogan">
      Deel een compliment en<br />
      laat de wereld tot bloei komen.
    </p>

    <!-- Een echte <button> werkt vanzelf met Tab, Enter en de spatiebalk -->
    <button class="start-knop" type="button" @click="emit('start')">
      Start
      <svg class="pijl" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </button>
  </section>
</template>

<style scoped>
/*
  Alles staat onder elkaar in één kolom. Zo kunnen het label en de titel
  elkaar nooit raken, hoe groot of klein het scherm ook is.
*/
.startscherm {
  position: fixed;
  inset: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 5vh max(1.25rem, 3vw) 8vh;
  /* op een heel laag scherm kun je scrollen */
  overflow: hidden auto;
  color: white;
  font-family:
    ui-rounded, 'SF Pro Rounded', 'Arial Rounded MT Bold', Nunito, system-ui,
    sans-serif;
  font-weight: 700;
  text-align: center;
  text-shadow:
    0 1px 3px rgb(75 40 85 / 45%),
    0 2px 16px rgb(75 40 85 / 60%);
}

.datum,
.titel,
.slogan,
.start-knop {
  flex-shrink: 0;
}

.datum {
  display: flex;
  align-items: center;
  align-self: flex-start;
  gap: 0.6em;
  margin: 0;
  font-size: clamp(0.95rem, 1.7vw, 1.6rem);
  line-height: 1.2;
}

.lichtpunt {
  width: 0.55em;
  height: 0.55em;
  border-radius: 50%;
  background: #fff3c4;
  box-shadow: 0 0 0.5em 0.2em #ffdb79;
}

/* groeit mee met de breedte én de hoogte van het scherm */
.titel {
  position: relative;
  margin: 0.15em 0 0;
  font-size: min(13.5vw, 14vh, max(7.4vw, 4.5rem));
  font-weight: 800;
  line-height: 1;
}

/* maten in em: de streepjes groeien mee met de titel */
.streepjes {
  position: absolute;
  top: -0.43em;
  left: calc(100% - 0.4em);
  width: 1.08em;
  fill: none;
  stroke: #ffe070;
  stroke-width: 12;
  stroke-linecap: round;
}

.slogan {
  margin: 0.7em 0 1.5em;
  font-size: clamp(1.15rem, min(2.65vw, 5vh), 2.6rem);
  line-height: 1.4;
}

.start-knop {
  display: flex;
  align-items: center;
  gap: 0.6em;
  /* duwt de knop naar de onderkant van het scherm */
  margin-top: auto;
  padding: 0.75em 1.6em 0.75em 2em;
  border: 4px solid white;
  border-radius: 999px;
  color: white;
  /* zelfde kleur als .open-knop in ComplimentForm.vue */
  background: #c9583f;
  box-shadow: 0 0.4rem 1.5rem rgb(75 40 85 / 30%);
  font-family: inherit;
  font-size: clamp(1.4rem, min(2.9vw, 5.2vh), 2.8rem);
  font-weight: inherit;
  line-height: 1.2;
  cursor: pointer;
}

.start-knop:hover {
  background: #b94c35;
}

.start-knop:focus-visible {
  outline: 4px solid #ffe7ae;
  outline-offset: 4px;
}

.pijl {
  width: 1em;
  fill: none;
  stroke: currentColor;
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/*
  Het dat.gui-paneel van de 3D-wereld staat op gsm achter de titel.
  We verbergen het zolang het startscherm er is; na Start komt het terug.
*/
:global(body:has(.startscherm) .dg.ac) {
  display: none;
}
</style>
