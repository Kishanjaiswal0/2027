import React from 'react';
import SceneCanvas from './components/SceneCanvas';
import HUD from './components/HUD';
import Modals from './components/Modals';
import FloatingHearts from './components/FloatingHearts';
import LoadingScreen from './components/LoadingScreen';
import StoryRunner from './components/StoryRunner';

export default function App() {
  return (
    <main className="app-shell">
      <SceneCanvas />
      <FloatingHearts />
      <HUD />
      <Modals />
      <StoryRunner />
      <LoadingScreen />
    </main>
  );
}
