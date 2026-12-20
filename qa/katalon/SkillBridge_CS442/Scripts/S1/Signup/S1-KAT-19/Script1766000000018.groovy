import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-19 - Existing email typed in another letter case
// Technique: EP invalid | Data: QA.S1@SKILLBRIDGE.DEV
// Expected: Alert 'An account with this email already exists'
try {
	SB.register('Katalon Dup', 'QA.S1@SKILLBRIDGE.DEV', 'Welcome2026')
	SB.expectText(SB.ERROR, 'already exists')
} finally {
	SB.close()
}
