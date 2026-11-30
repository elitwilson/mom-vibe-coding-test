import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { openStudentLog } from './lib/domain/student-log';
import { createRouter } from './lib/navigation/router';

const log = openStudentLog();
const router = createRouter();

const app = mount(App, { target: document.getElementById('app')!, props: { log, router } });

export default app;
