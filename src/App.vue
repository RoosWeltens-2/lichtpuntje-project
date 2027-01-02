<script setup>
import { ref } from 'vue';
import './style.css';
import ComplimentForm from './components/ComplimentForm.vue';
import StartScreen from './components/StartScreen.vue';
import ThreeScene from './components/ThreeScene.vue';

// Wordt true zodra de bezoeker op Start klikt
const isGestart = ref(false);

function ontvangCompliment(gegevens) {
  // Voorlopig tonen we de gegevens enkel in de console.
  // Later: opslaan in de database (issue #12)
  // Later: een bloem laten openbloeien (issue #13)
  console.log('Nieuw compliment:', gegevens);
}
</script>

<template>
  <!-- Staat los van isGestart: de 3D-wereld laadt meteen en maar één keer -->
  <ThreeScene />

  <!-- out-in: eerst verdwijnt het startscherm, pas daarna verschijnt de rest -->
  <Transition name="vervaag" mode="out-in">
    <StartScreen v-if="!isGestart" @start="isGestart = true" />
    <div v-else>
      <ComplimentForm @verstuur="ontvangCompliment" />
      <p class="label">
        Sleep om rond te kijken · Scroll om in of uit te zoomen
      </p>
    </div>
  </Transition>
</template>

<style scoped>
.vervaag-enter-active,
.vervaag-leave-active {
  transition: opacity 0.7s ease;
}

.vervaag-enter-from,
.vervaag-leave-to {
  opacity: 0;
}
</style>
