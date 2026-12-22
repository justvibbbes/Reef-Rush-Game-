import SwiftUI
import Capacitor
import RevenueCat
import WebKit

final class TideRushIAPHandler: NSObject, WKScriptMessageHandler {
    static let productID = "com.declancranley.reefrush.character_unlock_1"
    static let storageKey = "tide_rush_unlocked_characters"
    weak var webView: WKWebView?

    func savedIDs() -> [String] {
        UserDefaults.standard.stringArray(forKey: Self.storageKey) ?? []
    }

    func saveID(_ id: String) {
        var list = savedIDs()
        if !list.contains(id) {
            list.append(id)
            UserDefaults.standard.set(list, forKey: Self.storageKey)
        }
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        if action == "getSaved" {
            let ids = savedIDs()
            let json = (try? String(data: JSONEncoder().encode(ids), encoding: .utf8)) ?? "[]"
            webView?.evaluateJavaScript("window.__tideRushSyncUnlocked?.(\(json))")
            return
        }

        if action == "restore" {
            Task {
                _ = try? await Purchases.shared.restorePurchases()
                let ids = self.savedIDs()
                let json = (try? String(data: JSONEncoder().encode(ids), encoding: .utf8)) ?? "[]"
                await MainActor.run {
                    self.webView?.evaluateJavaScript("window.__tideRushRestoreDone?.(\(json))")
                }
            }
            return
        }

        if action == "purchase", let charId = body["characterId"] as? String {
            Task {
                let products = await Purchases.shared.products([Self.productID])
                guard let product = products.first else {
                    await MainActor.run {
                        self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Product unavailable in App Store\")")
                    }
                    return
                }
                do {
                    let result = try await Purchases.shared.purchase(product: product)
                    if result.userCancelled {
                        await MainActor.run {
                            self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", false, \"Purchase cancelled\")")
                        }
                    } else {
                        self.saveID(charId)
                        await MainActor.run {
                            self.webView?.evaluateJavaScript("window.__tideRushPurchaseResult?.(\"\(charId)\", true, \"\")")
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
