import React, { useEffect, useState, useRef } from 'react';
import { getCurrentLocation, isWithinWellRange } from '../utils/gps';
import { encryptMessage, decryptMessage } from '../utils/crypto';

// 井戸の指定座標（ターゲットとなる緯度経度に書き換えてください）
const TARGET_LAT = 35.681236; // 例: 東京駅
const TARGET_LON = 139.767125;

interface TheWellProps {
  onEmergencyEscape?: () => void;
}

export const TheWell: React.FC<TheWellProps> = ({ onEmergencyEscape }) => {
  const [status, setStatus] = useState<'checking' | 'in_range' | 'out_of_range' | 'error'>('checking');
  
  // HUD用の座標ステート
  const [coordsHUD, setCoordsHUD] = useState<{lat: number, lng: number} | null>(null);
  
  // コンソールに表示するテキスト行の配列
  const [logs, setLogs] = useState<string[]>([]);
  
  // ユーザー入力
  const [inputText, setInputText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
  const logsEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
  const fetchMessages = async (lat: number, lng: number, silent=false) => {
    try {
      if (!silent) {
        addLog("> CONNECTION ESTABLISHED...");
        addLog("> RECEIVING PAYLOAD...");
      }
      
      const res = await fetch(`/api/v1/orders/status?lat=${lat}&lng=${lng}`); 
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      
      let newLogs: string[] = [];
      if (Array.isArray(data)) {
        data.forEach((item: any) => {
          let text = item.message_payload || item.message;
          // 復号を試みる（自身が暗号化したものや、近傍に暗号化されたもの）
          const decrypted = decryptMessage(text, lat, lng);
          if (decrypted) text = decrypted;

          newLogs.push(`[DATA] ${text}`);
        });
      }
      
      if (!silent) {
        if (newLogs.length === 0) newLogs.push("[EMPTY] No packets found.");
        setLogs(prev => [...prev, ...newLogs]);
      } else {
        // silent = true （投稿後リフレッシュ時）
        setLogs(prev => [...prev, "--- REFRESH ---", ...newLogs]);
      }

    } catch (err: any) {
      if (!silent) setStatus('error');
    }
  };

  useEffect(() => {
    let watchId: number;

    const checkWell = async () => {
      try {
        const coords = await getCurrentLocation();
        setCoordsHUD({ lat: coords.latitude, lng: coords.longitude });
        
        const isInRange = isWithinWellRange(coords.latitude, coords.longitude, TARGET_LAT, TARGET_LON);

        if (isInRange) {
          setStatus('in_range');
          await fetchMessages(coords.latitude, coords.longitude);
        } else {
          setStatus('out_of_range');
        }

        // HUD用にリアルタイム監視を開始
        if (navigator.geolocation) {
          watchId = navigator.geolocation.watchPosition(
            (pos) => setCoordsHUD({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => {},
            { enableHighAccuracy: true, maximumAge: 0 }
          );
        }

      } catch (err: any) {
        setStatus('error');
      }
    };

    checkWell();

    return () => {
      if (watchId !== undefined && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ログが追加されたら一番下まで自動スクロール
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);


  // ---------- 3. メッセージの書き込み（Drop） ----------
  const handleDropMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !coordsHUD || isUploading) return;

    const payloadText = inputText.trim();
    setInputText('');
    
    // 暗号化ロジック (gps.ts と連携して自分の座標を鍵にする)
    const encrypted = encryptMessage(payloadText, coordsHUD.lat, coordsHUD.lng);

    addLog(`> ${payloadText}`);
    addLog("Uploading packet to the vein...");
    setIsUploading(true);

    try {
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toppingCode: "cheese_master",
          payload: encrypted, // DBには暗号化して保存
          lat: coordsHUD.lat,
          lng: coordsHUD.lng
        })
      });

      if (res.ok) {
        // 少し遅延を入れて、ターミナルっぽい重厚感を演出
        setTimeout(async () => {
          addLog("Data successfully sinked.");
          setIsUploading(false);
          // 送信直後、最新のドロップリストを再取得して表示
          await fetchMessages(coordsHUD.lat, coordsHUD.lng, true);
        }, 1200);
      } else {
        throw new Error("Upload failed.");
      }
    } catch (err) {
      setTimeout(() => {
        addLog("ERROR: Connection dropped.");
        setIsUploading(false);
      }, 1000);
    }
  };

  const addLog = (text: string) => {
    setLogs(prev => [...prev, text]);
  };

  // ============================================
  // UIのレンダリング
  // ============================================

  // ① 範囲外の場合
  if (status === 'out_of_range') {
    return (
      <div 
        className="min-h-screen bg-black text-green-500 flex items-center justify-center p-4 text-center font-bold"
        style={{ fontFamily: '"Courier New", Courier, monospace' }}
      >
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

  // ③ 範囲内の場合（The Well: 双方向ハッカーターミナルUI）
  return (
    <div 
      className="min-h-screen bg-black text-green-500 p-4 md:p-8 flex flex-col selection:bg-green-900 selection:text-green-100"
      style={{ fontFamily: '"Courier New", Courier, monospace' }}
      onClick={() => inputRef.current?.focus()} // 画面のどこを押しても入力欄にフォーカス
    >
      <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col relative">
        
        {/* レトロHUD: GPS座標と緊急回避コマンド */}
        <div className="absolute top-0 right-0 text-right z-10 pointer-events-none">
          <div className="text-green-900 font-bold text-xs tracking-widest animate-pulse mb-2">
            Press [ ESC ] to abort connection
          </div>
          {coordsHUD && (
            <div className="border border-green-800 bg-black/80 p-3 text-xs md:text-sm text-green-500 text-right shadow-[0_0_15px_rgba(0,255,0,0.15)] inline-block">
              <p className="opacity-70 border-b border-green-900 pb-1 mb-1">GPS LINK ACTIVE</p>
              <p>LAT: {coordsHUD.lat.toFixed(6)}</p>
              <p>LNG: {coordsHUD.lng.toFixed(6)}</p>
            </div>
          )}
        </div>

        {/* ターミナルウィンドウの枠 */}
        <div className="border border-green-800 p-4 md:p-6 flex-1 shadow-[0_0_15px_rgba(0,255,0,0.1)] flex flex-col relative mt-20 md:mt-16 bg-black">
          <h2 className="text-xl md:text-2xl font-bold mb-4 border-b border-green-800 pb-2">
            THE WELL - SECURE TERMINAL
          </h2>
          
          <div className="flex-1 overflow-y-auto opacity-90 text-sm md:text-base whitespace-pre-wrap break-words custom-scrollbar pb-4 space-y-1">
            {logs.length === 0 ? (
              <p className="animate-pulse">&gt; Syncing data...</p>
            ) : (
              logs.map((log, idx) => (
                <p key={idx} className="leading-relaxed">
                  {log}
                </p>
              ))
            )}
            <div ref={logsEndRef} />
          </div>
          
          {/* コマンド入力プロンプト (POST Drop 機能) */}
          <form onSubmit={handleDropMessage} className="mt-2 border-t border-green-800 pt-4 flex items-center bg-black">
            <span className="mr-2 font-bold">&gt;</span>
            <input
              ref={inputRef}
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isUploading}
              className="flex-1 bg-transparent outline-none text-green-500 caret-green-500 placeholder-green-900 font-bold w-full"
              placeholder="_"
              autoFocus
              autoComplete="off"
            />
            {isUploading && (
              <span className="w-3 h-5 bg-green-500 animate-pulse ml-2" />
            )}
          </form>
        </div>
      </div>
      
      {/* カスタムスクロールバーのスタイル (オプション) */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 8px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #000;
          border-left: 1px solid #003300;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #008000;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #00ff00;
        }
      `}</style>
    </div>
  );
};
