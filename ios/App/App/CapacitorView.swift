import SwiftUI
import Capacitor
import StoreKit
import WebKit

final class TideRushIAPHandler: NSObject, WKScriptMessageHandler {
    static let prefix = "com.declancranley.reefrush.char."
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

    func syncEntitlements() async -> [String] {
        var list = savedIDs()
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.revocationDate == nil,
               transaction.productID.hasPrefix(Self.prefix) {
                let charId = String(transaction.productID.dropFirst(Self.prefix.count))
                if !list.contains(charId) {
                    list.append(charId)
                }
            }
        }
        UserDefaults.standard.set(list, forKey: Self.storageKey)
        return list
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        if action == "getSaved" {
            Task {
                let ids = await self.syncEntitlements()
                let json = (try? String(data: JSONEncoder().encode(ids), encoding: .utf8)) ?? "[]"
                await MainActor.run {
                    self.webView?.evaluateJavaScript("window.__tideRushSyncUnlocked?.(\(json))")
                }
            }
            return
        }

        if action == "restore" {
            Task {
                try? await AppStore.sync()
                let ids = await self.syncEntitlements()
                let json = (try? String(data: JSONEncoder().encode(ids), encoding: .utf8)) ?? "[]"
                await MainActor.run {
                    self.webView?.evaluateJavaScript("window.__tideRushRestoreDone?.(\(json))")
                }
            }
            return
        }

        if action == "purchase", let charId = body["characterId"] as? String {
            let productID = Self.prefix + charId
            Task {
                do {
                    let products = try await Product.products(for: [productID])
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
                            self.saveID(charId)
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
