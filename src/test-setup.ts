import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';
import './lib/components/testing/dialog-polyfill';
import { setViewportWide } from './lib/components/testing/match-media';

beforeEach(() => setViewportWide(true));
