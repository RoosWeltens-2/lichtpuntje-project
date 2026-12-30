<script setup>
import { computed, nextTick, ref } from 'vue';

const emit = defineEmits(['verstuur']);

const isOpen = ref(false);
const naam = ref('');
const compliment = ref('');
const naamVeld = ref(null);

// trim() haalt spaties vooraan en achteraan weg.
// Zo telt een veld met enkel spaties ook als leeg.
const kanVersturen = computed(
  () => naam.value.trim() !== '' && compliment.value.trim() !== '',
);

async function openFormulier() {
  isOpen.value = true;
  // Het veld bestaat pas nadat Vue het formulier getekend heeft
  await nextTick();
  naamVeld.value.focus();
}

function sluitFormulier() {
  isOpen.value = false;
  naam.value = '';
  compliment.value = '';
}

function verstuurCompliment() {
  if (!kanVersturen.value) {
    return;
  }

  emit('verstuur', {
    naam: naam.value.trim(),
    compliment: compliment.value.trim(),
  });
  sluitFormulier();
}
</script>

<template>
  <button v-if="!isOpen" class="open-knop" type="button" @click="openFormulier">
    Deel een compliment
  </button>

  <!--
    tabindex="-1": na een klik naast de velden blijft de focus hier,
    zodat Escape blijft werken.
    keydown.stop: toetsen gaan niet verder naar de pagina. Anders verbergt
    dat.gui zijn paneel telkens als je een "h" typt in het compliment.
  -->
  <div
    v-else
    class="waas"
    tabindex="-1"
    @keydown.stop
    @keydown.esc="sluitFormulier"
  >
    <form class="formulier" @submit.prevent="verstuurCompliment">
      <div class="veld">
        <label for="naam">Aan wie?</label>
        <input
          id="naam"
          ref="naamVeld"
          v-model="naam"
          type="text"
          maxlength="40"
          autocomplete="off"
        />
      </div>

      <div class="veld veld-breed">
        <label for="compliment">Welk compliment?</label>
        <textarea
          id="compliment"
          v-model="compliment"
          rows="2"
          maxlength="120"
        ></textarea>
      </div>

      <button class="verstuur-knop" type="submit" :disabled="!kanVersturen">
        <span class="lichtbol">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </span>
        Laat het bloeien
      </button>

      <button class="stop-knop" type="button" @click="sluitFormulier">
        Stoppen
      </button>
    </form>
  </div>
</template>

<style scoped>
button {
  color: white;
  font-family: inherit;
  cursor: pointer;
}

button:focus-visible {
  outline: 3px solid #ffe7ae;
  outline-offset: 3px;
}

.open-knop {
  position: fixed;
  /* hoog genoeg voor de tekstbalk, die op gsm meerdere regels heeft */
  bottom: 8rem;
  left: 50%;
  padding: 0.9rem 1.6rem;
  border: 1px solid white;
  border-radius: 999px;
  background: #c9583f;
  box-shadow: 0 0.4rem 1.5rem rgb(75 40 85 / 30%);
  font-size: 1rem;
  font-weight: 700;
  white-space: nowrap;
  transform: translateX(-50%);
}

/* paarse waas over het hele scherm, boven de 3D-wereld */
.waas {
  position: fixed;
  inset: 0;
  z-index: 10;
  /* onderaan blijft plaats vrij voor de tekstbalk */
  padding: 1rem 1rem 8rem;
  outline: none;
  background: rgb(75 40 85 / 30%);
}

.formulier {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.4rem;
  height: 100%;
  /* op een laag scherm kun je scrollen */
  overflow-y: auto;
  color: white;
  text-shadow: 0 2px 10px rgb(75 40 85 / 75%);
}

/* auto-marges centreren verticaal, maar knippen niets af bij het scrollen */
.formulier > :first-child {
  margin-top: auto;
}

.formulier > :last-child {
  margin-bottom: auto;
}

.veld {
  position: relative;
  flex-shrink: 0;
  width: 100%;
  max-width: 26rem;
  text-align: center;
}

.veld-breed {
  max-width: 40rem;
}

label {
  color: #ffe7ae;
  font-size: 0.85rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

input,
textarea {
  display: block;
  width: 100%;
  padding: 0.3rem 0.5rem 0.6rem;
  border: 0;
  outline: none;
  color: white;
  background: transparent;
  font-family: inherit;
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  text-shadow: inherit;
  resize: none;
}

/* gouden lijn die links en rechts zacht uitloopt */
.veld::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(to right, transparent, #ffdb79, transparent);
}

/* dikkere lijn onder het veld waarin je typt */
.veld:focus-within::after {
  height: 4px;
}

.verstuur-knop {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: center;
  gap: 0.9rem;
  padding: 0.8rem 1.5rem 0.3rem;
  border: 0;
  border-radius: 1rem;
  background: transparent;
  font-size: 1rem;
  font-weight: 800;
  text-shadow: inherit;
}

.verstuur-knop:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.lichtbol {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4rem;
  border-radius: 50%;
  background: radial-gradient(circle, #fff3c4, #ffdb79 60%, #f3b94f);
  box-shadow: 0 0 1.4rem 0.3rem rgb(255 219 121 / 75%);
}

/* zonder ingevulde velden gloeit het bolletje niet */
.verstuur-knop:disabled .lichtbol {
  box-shadow: none;
}

.lichtbol svg {
  width: 1.8rem;
  fill: none;
  stroke: #8a3b2a;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.stop-knop {
  flex-shrink: 0;
  padding: 0.5rem 1rem;
  border: 0;
  background: transparent;
  font-size: 0.9rem;
  text-decoration: underline;
  text-shadow: inherit;
}

/* op laptop is de tekstbalk maar 1 regel hoog */
@media (min-width: 1000px) {
  .open-knop {
    bottom: 5.5rem;
  }
}
</style>
