import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pizza, Plus, Minus, Info, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';
import { isKillSequence } from '../utils/crypto';

interface Topping {
  id: string;
  name: string;
  calories: number;
  price: number;
}

const TOPPINGS: Topping[] = [
  { id: 'cheese', name: 'Extra Cheese', calories: 150, price: 2.0 },
  { id: 'pepperoni', name: 'Pepperoni', calories: 200, price: 2.5 },
  { id: 'jalapeno', name: 'Jalapeno', calories: 20, price: 1.0 },
  { id: 'secret_sauce', name: 'Secret Sauce', calories: 167, price: 3.0 },
  { id: 'mushroom', name: 'Mushroom', calories: 50, price: 1.5 },
  { id: 'death_sauce', name: 'Death Sauce', calories: 500, price: 5.0 },
  { id: 'marshmallow', name: 'Marshmallow', calories: 300, price: 2.0 },
  { id: 'sesame_seed', name: 'A Single Sesame Seed', calories: 1, price: 99.0 },
];

const BASE_CALORIES = 800;
const BASE_PRICE = 10.0;
const AWAKEN_CALORIES = 1337; // 1337 (Leet) カロリーで覚醒

interface PizzaAppProps {
  onAwaken: () => void;
  onKill?: () => void;
}

export const PizzaApp: React.FC<PizzaAppProps> = ({ onAwaken, onKill }) => {
  const [selectedToppings, setSelectedToppings] = useState<Record<string, number>>({});
  const [totalCalories, setTotalCalories] = useState(BASE_CALORIES);
  const [totalPrice, setTotalPrice] = useState(BASE_PRICE);

  // Fake Delivery Modal State
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [isOrdering, setIsOrdering] = useState(false);

  // Awaken sequence states
  const [awakenStage, setAwakenStage] = useState<'idle' | 'connecting' | 'network_error'>('idle');

  const handleToppingChange = (id: string, delta: number) => {
    if (awakenStage !== 'idle') return; // 覚醒シーケンス中は変更不可
    setSelectedToppings(prev => {
      const current = prev[id] || 0;
      const next = Math.max(0, current + delta);
      return { ...prev, [id]: next };
    });
  };

  useEffect(() => {
    let cals = BASE_CALORIES;
    let price = BASE_PRICE;
    
    Object.entries(selectedToppings).forEach(([id, count]) => {
      const topping = TOPPINGS.find(t => t.id === id);
      if (topping) {
        const countNum = Number(count);
        cals += topping.calories * countNum;
        price += topping.price * countNum;
      }
    });

    setTotalCalories(cals);
    setTotalPrice(price);

    // キルシーケンス実行
    if (isKillSequence(selectedToppings)) {
      if (onKill) onKill();
      return;
    }

    // 覚醒プロセスの発火
    if (cals === AWAKEN_CALORIES && awakenStage === 'idle') {
      setAwakenStage('connecting');
      
      const timer1 = setTimeout(() => {
        setAwakenStage('network_error');
        
        const timer2 = setTimeout(() => {
          onAwaken();
        }, 3000);
        return () => clearTimeout(timer2);
      }, 2500);
      
      return () => clearTimeout(timer1);
    } else if (cals !== AWAKEN_CALORIES && awakenStage !== 'idle') {
      setAwakenStage('idle');
    }
  }, [selectedToppings, onAwaken, onKill, awakenStage]);

  const handlePlaceOrder = async () => {
    setIsOrdering(true);
    // ログや通信履歴に残っても怪しくないように、ダミーの注文リクエストを送信
    try {
      await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toppingCode: "standard",
          payload: "dummy_order",
          lat: 0,
          lng: 0
        })
      });
    } catch(e) {
      // エラーは無視して進める
    }
    
    // UI側のラグを演出して偽の完了モーダルを表示
    setTimeout(() => {
      setIsOrdering(false);
      setShowOrderModal(true);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-orange-50 text-slate-800 p-6 font-sans relative overflow-hidden flex items-center justify-center">
      {/* Fake Order Completion Modal */}
      <AnimatePresence>
        {showOrderModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl text-center relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-2 bg-green-500"></div>
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-black mb-2">Order Confirmed!</h2>
              <p className="text-slate-600 mb-6">Your delicious meme pizza is being prepared right now.</p>
              
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-bold text-slate-400">ORDER ID</span>
                  <span className="font-mono font-bold text-slate-800">#GP-88234</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-400">EST. DELIVERY</span>
                  <span className="font-bold text-slate-800">30-45 mins</span>
                </div>
              </div>

              <button 
                onClick={() => setShowOrderModal(false)}
                className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors"
              >
                Track Order
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Network Error Toast (Awaken Sequence) */}
      <AnimatePresence>
        {awakenStage === 'network_error' && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-4 left-0 right-0 z-50 flex justify-center"
          >
            <div className="bg-red-500 text-white px-4 py-3 rounded-lg shadow-xl flex items-center space-x-3 font-bold text-sm w-[90%] max-w-md">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>Network Error: Retrying in background...</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto bg-white rounded-3xl shadow-xl overflow-hidden relative w-full"
      >
        {/* Connecting Progress Overlay (Awaken Sequence) */}
        <AnimatePresence>
          {awakenStage === 'connecting' && (
             <motion.div 
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               className="absolute inset-0 bg-white/90 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6"
             >
               <Loader2 className="w-12 h-12 text-orange-500 animate-spin mb-6" />
               <p className="font-black text-slate-800 text-xl animate-pulse">Connecting to Server...</p>
               <p className="text-sm text-slate-500 mt-2 text-center">Fetching latest ingredients</p>
               <div className="w-full max-w-[200px] h-2 bg-slate-200 rounded-full mt-6 overflow-hidden">
                 <motion.div 
                   initial={{ width: '0%' }}
                   animate={{ width: '85%' }}
                   transition={{ duration: 2.2, ease: "easeOut" }}
                   className="h-full bg-orange-500 rounded-full"
                 />
               </div>
             </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="bg-orange-500 p-6 text-white text-center rounded-b-3xl shadow-md relative z-10">
          <Pizza className="w-16 h-16 mx-auto mb-4 shadow-sm" />
          <h1 className="text-3xl font-black tracking-tight">Meme Pizza</h1>
          <p className="text-orange-100 font-medium mt-1">限界オーダーメイド</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          <div className="flex justify-between items-center bg-orange-100 p-4 rounded-2xl">
            <div>
              <p className="text-sm text-orange-600 font-bold uppercase tracking-wider">Total Calories</p>
              <p className={`text-3xl font-black transition-colors duration-300 ${totalCalories === AWAKEN_CALORIES ? 'text-slate-800 opacity-50' : 'text-slate-800'}`}>
                {totalCalories} <span className="text-lg text-slate-500 font-medium">kcal</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-orange-600 font-bold uppercase tracking-wider">Price</p>
              <p className="text-3xl font-black text-slate-800">${totalPrice.toFixed(2)}</p>
            </div>
          </div>

          <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2">
            <h2 className="text-xl font-bold border-b pb-2 sticky top-0 bg-white z-10">Choose Toppings</h2>
            {TOPPINGS.map(topping => (
              <div key={topping.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors">
                <div>
                  <p className="font-bold text-lg leading-tight">{topping.name}</p>
                  <p className="text-sm text-slate-500 mt-1">+{topping.calories} kcal / +${topping.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center space-x-3 bg-slate-100 rounded-full p-1 ml-4 shadow-inner">
                  <button 
                    onClick={() => handleToppingChange(topping.id, -1)}
                    className="p-2 bg-white rounded-full shadow-sm hover:bg-slate-50 active:scale-95 transition-transform"
                    disabled={!selectedToppings[topping.id] || awakenStage !== 'idle'}
                    aria-label="Decrease quantity"
                    title="Decrease quantity"
                  >
                    <Minus className="w-4 h-4 text-slate-600" />
                  </button>
                  <span className="font-bold w-4 text-center">{selectedToppings[topping.id] || 0}</span>
                  <button 
                    onClick={() => handleToppingChange(topping.id, 1)}
                    className="p-2 bg-orange-500 text-white rounded-full shadow-sm hover:bg-orange-600 active:scale-95 transition-transform disabled:opacity-50"
                    disabled={awakenStage !== 'idle'}
                    aria-label="Increase quantity"
                    title="Increase quantity"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={handlePlaceOrder}
            disabled={isOrdering || awakenStage !== 'idle'}
            className="w-full bg-slate-900 text-white font-bold text-lg py-4 rounded-2xl shadow-lg hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center justify-center space-x-2 disabled:opacity-70"
          >
            {isOrdering ? <Loader2 className="w-6 h-6 animate-spin" /> : <span>Place Order</span>}
          </button>
          
          <div className="text-center text-xs text-slate-400 flex items-center justify-center space-x-1 mt-4">
            <Info className="w-3 h-3" />
            <span>Calories are estimates. Eat responsibly.</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
