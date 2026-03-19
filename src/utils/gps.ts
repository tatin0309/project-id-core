/**
 * src/utils/gps.ts
 * GPS情報の取得および距離計算モジュール
 */

/**
 * ブラウザまたはAndroidのGeolocation APIを使用して現在の位置情報を取得する
 * @returns {Promise<GeolocationCoordinates>} 現在の座標情報
 */
export const getCurrentLocation = (): Promise<GeolocationCoordinates> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("お使いのブラウザや端末はGeolocation APIをサポートしていません。"));
      return;
    }

    // 取得オプション（高精度を要求）
    const options: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      (position: GeolocationPosition) => {
        resolve(position.coords);
      },
      (error: GeolocationPositionError) => {
        reject(error);
      },
      options
    );
  });
};

/**
 * ハバサイン公式（Haversine formula）を使用して、2点間の距離を計算する
 * @param lat1 現在地の緯度
 * @param lon1 現在地の経度
 * @param lat2 ターゲット（井戸）の緯度
 * @param lon2 ターゲット（井戸）の経度
 * @returns {number} 2点間の距離（メートル）
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371e3; // 地球の平均半径 (メートル)
  const toRadians = (deg: number) => (deg * Math.PI) / 180;

  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const deltaPhi = toRadians(lat2 - lat1);
  const deltaLambda = toRadians(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // 距離（メートル）
};

/**
 * 現在地が『井戸（指定座標）』の半径50m以内にあるかどうかを判定する
 * @param currentLat 現在地の緯度
 * @param currentLon 現在地の経度
 * @param targetLat 井戸の緯度
 * @param targetLon 井戸の経度
 * @returns {boolean} 50m以内であれば true、そうでなければ false
 */
export const isWithinWellRange = (
  currentLat: number,
  currentLon: number,
  targetLat: number,
  targetLon: number
): boolean => {
  const RADIUS_THRESHOLD_METERS = 50; // 判定基準（半径50m）
  
  const distance = calculateDistance(
    currentLat,
    currentLon,
    targetLat,
    targetLon
  );

  return distance <= RADIUS_THRESHOLD_METERS;
};
