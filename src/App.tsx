/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { PizzaApp } from './components/PizzaApp';
import { TheWell } from './components/TheWell';

export default function App() {
  const [isAwakened, setIsAwakened] = useState(false);

  // キルシーケンスが発動した際の処理
  const handleKillSequence = async () => {
    try {
      const res = await fetch('/kill', { method: 'POST' });
      if (res.ok) {
        localStorage.clear(); // ローカルストレージをすべてクリア
        window.location.reload(); // アプリを初期化（リロード）
      }
    } catch (err) {
      console.error('Kill sequence failed:', err);
    }
  };

  return (
    <>
      {!isAwakened ? (
        <PizzaApp 
          onAwaken={() => setIsAwakened(true)} 
          onKill={handleKillSequence}
        />
      ) : (
        <TheWell onEmergencyEscape={() => setIsAwakened(false)} />
      )}
    </>
  );
}
