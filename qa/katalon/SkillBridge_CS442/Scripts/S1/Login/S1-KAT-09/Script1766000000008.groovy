import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-09 - Sign out from the account menu
// Technique: EP (session end) | Data: qa.s1@skillbridge.dev / QaPass2026!
// Expected: After 'Sign out' the token is removed and /profile redirects to /login
try {
	SB.loginUI(GlobalVariable.S1_EMAIL, GlobalVariable.QA_PASSWORD)
	SB.expectUrl('/dashboard')
	SB.click('button[aria-haspopup="menu"]')
	SB.clickText('button', 'Sign out')
	SB.go('/profile')
	SB.expectUrl('/login')
} finally {
	SB.close()
}
