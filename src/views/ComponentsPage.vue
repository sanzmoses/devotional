<script setup>
// Loads PrimeVue only for the component showcase, so readers don't download it
import { getCurrentInstance } from 'vue';
import '../assets/main.css'
import 'primeflex/primeflex.css';

import PrimeVue from 'primevue/config';
import Aura from '@primevue/themes/aura';
import ToastService from 'primevue/toastservice';

import Toast from 'primevue/toast';
import InputText from 'primevue/inputtext';
import Password from 'primevue/password';
import InputNumber from 'primevue/inputnumber';
import Dropdown from 'primevue/dropdown';
import Calendar from 'primevue/calendar';
import Checkbox from 'primevue/checkbox';
import RadioButton from 'primevue/radiobutton';
import Button from 'primevue/button';
import Card from 'primevue/card';
import DataTable from 'primevue/datatable';
import Column from 'primevue/column';
import Dialog from 'primevue/dialog';
import Menu from 'primevue/menu';
import Popover from 'primevue/popover';

import ComponentsView from './ComponentsView.vue';

const { app } = getCurrentInstance().appContext;

app.use(PrimeVue, { theme: { preset: Aura } });
app.use(ToastService);

const components = {
  Toast, InputText, Password, InputNumber, Dropdown, Calendar, Checkbox, RadioButton,
  Button, Card, DataTable, Column, Dialog, Menu, Popover,
};
for (const [name, component] of Object.entries(components)) {
  if (!app.component(name)) app.component(name, component);
}
</script>

<template>
  <Toast />
  <ComponentsView />
</template>
