import React, { useEffect, useState } from 'react';
import { getCurrentLocation, isWithinWellRange } from '../utils/gps';

// 井戸の指定座標（ターゲットとなる緯度経度に書き換えてください）
const TARGET_LAT = 35.681236; // 例: 東京駅
const TARGET_LON = 139.767125;

interface TheWellProps {
  onEmergencyEscape?: () => void;
}

export const TheWell: React.FC<TheWellProps> = ({ onEmergencyEscape }) => {
  const [status, setStatus] = useState<'checking' | 'in_range' | 'out_of_range' | 'error'>('checking');
  
  // メッセージの全量と、一文字ずつ表示するためのステート
  const [fullMessage, setFullMessage] = useState<string>('');
  const [typedMessage, setTypedMessage] = useState<string>('');

  // ---------- 1. 緊急回避機能 (Escキー監視) ----------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Escキーが押されたら強制的にピザ注文アプリ側に戻す
      if (e.key === 'Escape') {
        if (onEmergencyEscape) onEmergencyEscape();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onEmergencyEscape]);

  // ---------- 2. 位置情報とメッセージのフェッチ ----------
  useEffect(() => {
    const checkWell = async () => {
      try {
        const coords = await getCurrentLocation();
        const isInRange = isWithinWellRange(coords.latitude, coords.longitude, TARGET_LAT, TARGET_LON);

        if (isInRange) {
          setStatus('in_range');
          await fetchMessage();
        } else {
          setStatus('out_of_range');
        }
      } catch (err: any) {
        // [要件]: GPSオフ時はエラーを見せずに偽ローディングへ
        setStatus('error');
      }
    };

    const fetchMessage = async () => {
      try {
        const res = await fetch('/pick'); 
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        
        // メッセージを構成
        const text = [
          "> CONNECTION ESTABLISHED...",
          "> RECEIVING PAYLOAD...",
          `> ${data.message || data.encrypted_message || JSON.stringify(data)}`
        ].join('\n\n');

        setFullMessage(text);
      } catch (err: any) {
        // [要件]: サーバー通信失敗時もエラーを見せずに偽ローディングへ
        setStatus('error');
      }
    };

    checkWell();
  }, []);

  // ---------- 3. タイピングアニメーション制御 ----------
  useEffect(() => {
    if (status !== 'in_range' || !fullMessage) return;

    let i = 0;
    const speed = 40; // 1文字あたりの表示速度（ミリ秒）
    
    const intervalId = setInterval(() => {
      setTypedMessage(fullMessage.substring(0, i));
      i++;
      if (i > fullMessage.length) {
        clearInterval(intervalId);
      }
    }, speed);

    return () => clearInterval(intervalId);
  }, [fullMessage, status]);


  // ============================================
  // UIのレンダリング
  // ============================================

  // ① 範囲外の場合
  if (status === 'out_of_range') {
    return (
      <div className="min-h-screen bg-black text-green-500 flex items-center justify-center font-mono p-4 text-center">
        <h1 className="text-xl md:text-3xl">この場所には井戸は存在しない。</h1>
      </div>
    );
  }

  // ② 位置情報のチェック中 / または「エラー発生時の隠蔽」
  if (status === 'checking' || status === 'error') {
    return (
      <div className="min-h-screen bg-orange-50 text-orange-600 flex items-center justify-center font-sans p-4 text-center">
        <div className="space-y-4">
          <p className="animate-pulse text-2xl font-bold">ただいまピザの生地を寝かせています...</p>
          <p className="text-sm text-orange-400 opacity-80">This process takes a moment. Please be patient.</p>
        </div>
      </div>
    );
  }

  // ③ 範囲内の場合（ハッカーターミナルUI）
  return (
    <div className="min-h-screen bg-black text-green-500 font-mono p-4 md:p-8 flex flex-col selection:bg-green-900 selection:text-green-100">
      <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col">
        
        {/* 緊急回避用のヒント */}
        <div className="mb-2 text-right">
          <span className="text-green-800 text-xs tracking-widest animate-pulse">Press [ ESC ] to abort connection</span>
        </div>

        {/* ターミナルウィンドウの枠 */}
        <div className="border border-green-800 p-4 md:p-6 flex-1 shadow-[0_0_15px_rgba(0,255,0,0.1)] overflow-y-auto">
          <h2 className="text-xl md:text-2xl font-bold mb-6 border-b border-green-800 pb-2">THE WELL - SECURE TERMINAL</h2>
          
          <div className="opacity-90 text-sm md:text-base whitespace-pre-wrap break-words">
            {!fullMessage ? (
              <p className="animate-pulse">> Syncing data...</p>
            ) : (
              <p>
                {typedMessage}
                {/* 進行中のみ文字の後ろで点滅するカーソル */}
                {typedMessage.length < fullMessage.length && (
                  <span className="inline-block w-2.5 h-4 bg-green-500 ml-1 translate-y-0.5"></span>
                )}
              </p>
            )}
          </div>
          
          {/* タイピング完了後に出現する最下部の点滅カーソル */}
          {fullMessage && typedMessage.length === fullMessage.length && (
            <div className="mt-4 flex items-center">
              <span className="mr-2">></span>
              <span className="w-3 h-5 bg-green-500 animate-pulse"></span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
