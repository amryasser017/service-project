import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-16 - Email of exactly 120 characters
// Technique: BVA max (120) | Data: 113-char local part + '@qa.dev'
// Expected: Account created; /onboarding
try {
	SB.register('Katalon Tester', SB.emailOfLength(120), 'Welcome2026')
	SB.expectUrl('/onboarding')
} finally {
	SB.close()
}
