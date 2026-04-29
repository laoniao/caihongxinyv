import requests
import json
import time
import hashlib
import hmac
import os

class HunyuanBot:
    def __init__(self, secret_id, secret_key, region="ap-guangzhou"):
        self.secret_id = secret_id
        self.secret_key = secret_key
        self.region = region
        self.endpoint = "hunyuan.tencentcloudapi.com"
        self.service = "hunyuan"
        self.version = "2023-09-01"
        self.action = "ChatCompletions"
        # 对话历史
        self.messages = []

    def _sign(self, payload):
        """腾讯云 API v3 签名算法"""
        # 1. 拼接规范请求串
        http_request_method = "POST"
        canonical_uri = "/"
        canonical_querystring = ""
        ct = "application/json; charset=utf-8"
        canonical_headers = f"content-type:{ct}\nhost:{self.endpoint}\n"
        signed_headers = "content-type;host"
        hashed_request_payload = hashlib.sha256(payload.encode("utf-8")).hexdigest()
        canonical_request = f"{http_request_method}\n{canonical_uri}\n{canonical_querystring}\n{canonical_headers}\n{signed_headers}\n{hashed_request_payload}"

        # 2. 拼接待签名字符串
        algorithm = "TC3-HMAC-SHA256"
        timestamp = int(time.time())
        date = time.strftime("%Y-%m-%d", time.gmtime(timestamp))
        credential_scope = f"{date}/{self.service}/tc3_request"
        hashed_canonical_request = hashlib.sha256(canonical_request.encode("utf-8")).hexdigest()
        string_to_sign = f"{algorithm}\n{timestamp}\n{credential_scope}\n{hashed_canonical_request}"

        # 3. 计算签名
        def sign(key, msg):
            return hmac.new(key, msg.encode("utf-8"), hashlib.sha256).digest()

        secret_date = sign(("TC3" + self.secret_key).encode("utf-8"), date)
        secret_service = sign(secret_date, self.service)
        secret_signing = sign(secret_service, "tc3_request")
        signature = hmac.new(secret_signing, string_to_sign.encode("utf-8"), hashlib.sha256).hexdigest()

        # 4. 拼接 Authorization
        authorization = f"{algorithm} Credential={self.secret_id}/{credential_scope}, SignedHeaders={signed_headers}, Signature={signature}"
        return authorization, timestamp

    def chat(self, user_input, model="hunyuan-lite"):
        self.messages.append({"Role": "User", "Content": user_input})
        
        # 构造请求体
        payload_dict = {
            "Model": model,
            "Messages": self.messages,
            # Stream: False # 默认非流式
        }
        payload = json.dumps(payload_dict)

        # 计算签名
        authorization, timestamp = self._sign(payload)

        # 发送请求
        url = f"https://{self.endpoint}/"
        headers = {
            "Authorization": authorization,
            "Content-Type": "application/json; charset=utf-8",
            "Host": self.endpoint,
            "X-TC-Action": self.action,
            "X-TC-Timestamp": str(timestamp),
            "X-TC-Version": self.version,
            "X-TC-Region": self.region
        }

        try:
            response = requests.post(url, headers=headers, data=payload)
            response.raise_for_status()
            res_data = response.json()
            
            if "Response" in res_data and "Choices" in res_data["Response"]:
                reply = res_data["Response"]["Choices"][0]["Message"]["Content"]
                self.messages.append({"Role": "Assistant", "Content": reply})
                return reply
            else:
                error_msg = res_data.get("Response", {}).get("Error", {}).get("Message", "未知错误")
                return f"❌ API 错误: {error_msg}"
        except Exception as e:
            if self.messages and self.messages[-1]['Role'] == 'User':
                self.messages.pop()
            return f"❌ 请求失败: {str(e)}"

def main():
    # ================= 配置区域 =================
    # 只需要这三个参数
    MY_SECRET_ID = "在此处粘贴你的 SecretId"
    MY_SECRET_KEY = "在此处粘贴你的 SecretKey"
    # 模型名称: hunyuan-lite, hunyuan-standard, hunyuan-pro
    MODEL_NAME = "hunyuan-lite" 
    # ===========================================

    if MY_SECRET_ID == "在此处粘贴你的 SecretId":
        print("❌ 请先在代码中填入 SecretId 和 SecretKey！")
        return

    bot = HunyuanBot(secret_id=MY_SECRET_ID, secret_key=MY_SECRET_KEY)
    
    print("\n" + "="*40)
    print(f"🤖 腾讯混元 ({MODEL_NAME}) 已启动")
    print("💡 输入 'exit' 退出")
    print("="*40 + "\n")

    while True:
        user_input = input("你: ")
        if user_input.lower() == 'exit': break
        if not user_input.strip(): continue
        
        print(f"AI ({MODEL_NAME}): ", end="", flush=True)
        response = bot.chat(user_input, model=MODEL_NAME)
        print(response + "\n")

if __name__ == "__main__":
    main()
