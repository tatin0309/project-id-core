package com.meme.pizza

import android.util.Base64
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec

object WellCrypto {
    private const val AES_MODE = "AES/GCM/NoPadding"
    private const val GCM_TAG_LENGTH = 128
    private const val IV_LENGTH = 12

    /**
     * フロント（React側）から渡されたラッキーカロリー値をシードにAES暗号鍵を生成する
     */
    private fun deriveKey(luckyCalories: Int): ByteArray {
        val seedString = "GIGAPIZZA-SEED-VAL-$luckyCalories"
        val digest = MessageDigest.getInstance("SHA-256")
        // SHA-256を用いて 256bit(32byte) の完全な固定長キーを生成する
        return digest.digest(seedString.toByteArray(Charsets.UTF_8))
    }

    /**
     * カロリー値（シード）を利用したネイティブAES-256復号メソッド
     * JNIやReact Native / Expo 経由でフロント呼び出しを前提とする
     */
    fun decryptNative(encryptedBase64: String, luckyCalories: Int): String? {
        return try {
            val combined = Base64.decode(encryptedBase64, Base64.NO_WRAP)
            
            // 先頭12バイトがIV（初期化ベクトル）、残りが暗号本体
            val iv = combined.copyOfRange(0, IV_LENGTH)
            val ciphertext = combined.copyOfRange(IV_LENGTH, combined.size)
            
            val cipher = Cipher.getInstance(AES_MODE)
            val keySpec = SecretKeySpec(deriveKey(luckyCalories), "AES")
            val gcmSpec = GCMParameterSpec(GCM_TAG_LENGTH, iv)
            
            cipher.init(Cipher.DECRYPT_MODE, keySpec, gcmSpec)
            val plaintext = cipher.doFinal(ciphertext)
            
            String(plaintext, Charsets.UTF_8)
        } catch (e: Exception) {
            // カロリー値の間違い、もしくはデータ破損による復号失敗
            null 
        }
    }
}
