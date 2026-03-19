package com.meme.pizza

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query

// --- Stealth Data Classes ---
data class OrderItem(
    val item_id: String,
    val quantity: Int
)

data class OrderRequest(
    val order_id: String,
    val items: List<OrderItem>,
    val delivery_lat: Double,
    val delivery_lng: Double,
    val special_request: String // 暗号化ペイロード
)

data class StoreLocationResponse(
    val store_id: String,
    val distance_m: Double,
    val promotional_code: String // 暗号化ペイロード
)

// --- Retrofit Interface ---
interface PizzaApiService {
    // 表向き: 注文確定 / 裏向き: The WellへのDrop
    @POST("/api/order/place")
    suspend fun placeOrder(@Body request: OrderRequest): Response<Any>

    // 表向き: 近隣店舗検索 / 裏向き: The WellからのPick
    @GET("/api/order/nearby_stores")
    suspend fun getNearbyStores(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double,
        @Query("radius_m") radiusM: Double = 100.0
    ): Response<List<StoreLocationResponse>>
}

// --- Usage Example (ViewModel or Repository) ---
/*
suspend fun dropIntoTheWell(api: PizzaApiService, message: String, lat: Double, lng: Double) {
    // 1. メッセージを暗号化
    val encryptedPayload = WellCrypto.encrypt(message)
    
    // 2. ピザの注文パケットに偽装
    val fakeOrder = OrderRequest(
        order_id = "ORD-${System.currentTimeMillis()}",
        items = listOf(OrderItem("cheese", 1), OrderItem("pepperoni", 1)),
        delivery_lat = lat,
        delivery_lng = lng,
        special_request = encryptedPayload // ここに隠す
    )
    
    // 3. 非同期で送信 (Stealth Drop)
    api.placeOrder(fakeOrder)
}
*/
