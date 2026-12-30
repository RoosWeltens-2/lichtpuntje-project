<script setup>
import './style.css';
import ComplimentForm from './components/ComplimentForm.vue';
import ThreeScene from './components/ThreeScene.vue';

function ontvangCompliment(gegevens) {
  // Voorlopig tonen we de gegevens enkel in de console.
  // Later: opslaan in de database (issue #12)
  // Later: een bloem laten openbloeien (issue #13)
  console.log('Nieuw compliment:', gegevens);
}
</script>

<template>
  <ThreeScene />
  <ComplimentForm @verstuur="ontvangCompliment" />
</template>
