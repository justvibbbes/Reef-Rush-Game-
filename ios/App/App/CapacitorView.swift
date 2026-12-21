import SwiftUI
import Capacitor
import StoreKit
import WebKit

final class TideRushIAPHandler: NSObject, WKScriptMessageHandler {
    static let productID = "com.declancranley.reefrush.single_character_unlock"
    static let storageKey = "tide_rush_unlocked_characters"
    weak var webView: WKWebView?

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        if action == "getSaved" {
            let saved = UserDefaults.standard.stringArray(forKey: Self.storageKey) ?? []
            if let data = try? JSONSerialization.data(withJSONObject: saved),
               let json = String(data: data, encoding: .utf8) {
                DispatchQueue.main.async {
                    self.webView?.evaluateJavaScript("window.__tideRushSyncSaved?.(\(json))")
                }
            }
            return
        }

        if action == "restore" {
            Task {
                try? await AppStore.sync()
                let saved = UserDefaults.standard.stringArray(forKey: Self.storageKey) ?? []
                if let data = try? JSONSerialization.data(withJSONObject: saved),
                   let json = String(data: data, encoding: .utf8) {
                    await MainActor.run {
                        self.webView?.evaluateJavaScript("window.__tideRushRestoreDone?.(\(json))")
                    }
                }
            }
            return
        }

        if action == "purchase", let charId = body["characterId"] as? String {
            Task {
                do {
                    let products = try await Product.products(for: [Self.productID])
                    guard let product = products.first else {
                        await MainActor.run {
                            self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Product unavailable in App Store\")")
                        }
                        return
                    }
                    let result = try await product.purchase()
                    switch result {
                    case .success(let verification):
                        switch verification {
                        case .verified(let transaction):
                            await transaction.finish()
                            var saved = UserDefaults.standard.stringArray(forKey: Self.storageKey) ?? []
                            if !saved.contains(charId) {
                                saved.append(charId)
                                UserDefaults.standard.set(saved, forKey: Self.storageKey)
                            }
                            await MainActor.run {
                                self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", true, \"\")")
                            }
                        case .unverified(_, _):
                            await MainActor.run {
                                self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Purchase could not be verified\")")
                            }
                        }
                    case .userCancelled:
                        await MainActor.run {
                            self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Purchase cancelled\")")
                        }
                    case .pending:
                        await MainActor.run {
                            self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Purchase pending approval\")")
                        }
                    @unknown default:
                        await MainActor.run {
                            self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Purchase failed\")")
                        }
                    }
                } catch {
                    let msg = error.localizedDescription.replacingOccurrences(of: "\"", with: "\\\"")
                    await MainActor.run {
                        self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"\(msg)\")")
                    }
                }
            }
        }
    }
}

struct CapacitorView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CAPBridgeViewController {
        let vc = CAPBridgeViewController()
        DispatchQueue.main.async {
            if let webView = vc.webView {
                let handler = TideRushIAPHandler()
                handler.webView = webView
                objc_setAssociatedObject(webView, "tideRushIAPHandler", handler, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
                webView.configuration.userContentController.removeScriptMessageHandler(forName: "tideRushIAP")
                webView.configuration.userContentController.add(handler, name: "tideRushIAP")
            }
        }
        return vc
    }

    func updateUIViewController(_ uiViewController: CAPBridgeViewController, context: Context) {}
}
