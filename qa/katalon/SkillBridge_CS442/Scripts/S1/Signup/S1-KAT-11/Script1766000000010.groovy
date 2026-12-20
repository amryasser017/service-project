import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-11 - Register a new account
// Technique: EP valid | Data: Katalon Tester / unique email / Welcome2026
// Expected: Redirect to /onboarding
try {
	SB.register('Katalon Tester', SB.uniqueEmail('kat11'), 'Welcome2026')
	SB.expectUrl('/onboarding')
} finally {
	SB.close()
}
