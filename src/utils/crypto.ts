// 簡易的な暗号化・署名ロジックのモック（リング署名の概念を模倣）
export const generateAnonymousSignature = (message: string): string => {
  // 実際のリング署名では、複数の公開鍵を混ぜて「誰かが署名した」ことを証明するが、
  // ここではハッシュ化とランダムなソルトで匿名性を表現するモック実装。
  const salt = Math.random().toString(36).substring(2, 15);
  const raw = `${message}-${salt}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const char = raw.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `ring_sig_${Math.abs(hash).toString(16)}_${salt}`;
};

export const encryptMessage = (message: string, lat: number, lng: number): string => {
  // 座標（井戸）を鍵の一部として暗号化するモック
  const geoKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
  return btoa(encodeURIComponent(`${message}::${geoKey}`));
};

export const decryptMessage = (encrypted: string, lat: number, lng: number): string | null => {
  try {
    const decoded = decodeURIComponent(atob(encrypted));
    const [message, geoKey] = decoded.split('::');
    const currentGeoKey = `${lat.toFixed(3)},${lng.toFixed(3)}`;
    
    // 現在の座標が暗号化時の座標と一致（または近い）場合のみ復号成功とする
    if (geoKey === currentGeoKey) {
      return message;
    }
    return null; // 座標が異なる場合は復号失敗
  } catch (e) {
    return null;
  }
};

export const isKillSequence = (selectedToppings: Record<string, number>): boolean => {
  // 特定のトッピング（death_sauce, marshmallow, sesame_seed）が全て1つ以上選ばれたらtrue
  return (
    (selectedToppings['death_sauce'] || 0) >= 1 && 
    (selectedToppings['marshmallow'] || 0) >= 1 && 
    (selectedToppings['sesame_seed'] || 0) >= 1
  );
};
