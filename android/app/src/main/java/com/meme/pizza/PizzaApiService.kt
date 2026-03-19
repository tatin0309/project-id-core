package com.meme.pizza

import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.Headers
import retrofit2.http.POST
import retrofit2.http.Query

// --- Stealth Payload Wrappers ---
// 通信時に「注文内容」に偽装するためのデータ構造
data class FakePizzaPayload(
    val toppingCode: String,
    val payload: String // この中に暗号化されたメッセージが隠される
)

data class WellResponse(
    val status: String,
    val deliveryMessage: String // ここで拾い上げる
)

interface PizzaApiService {

    // ========== The Well : MESSAGE DROP ==========
    // 表向きはピザの注文送信、裏は /drop へのデータ投下
    @Headers(
        "User-Agent: GigaPizza-Client/2.4.0 (Android; OrderManager)",
        "X-Requested-With: com.meme.pizza",
        "Accept: application/json"
    )
    @POST("/drop")
    suspend fun dropIntoWell(
        @Header("Authorization") authHeader: String,
        @Body fakeOrder: FakePizzaPayload
    ): Response<Any>

    // ========== The Well : MESSAGE PICK ==========
    // 表向きは配達状況確認、裏は /pick からのデータ取得
    @Headers(
        "User-Agent: GigaPizza-Client/2.4.0 (Android; OrderManager)",
        "X-Requested-With: com.meme.pizza",
        "Cache-Control: no-cache"
    )
    @GET("/pick")
    suspend fun pickFromWell(
        @Query("lat") lat: Double,
        @Query("lng") lng: Double
    ): Response<List<WellResponse>>
}
