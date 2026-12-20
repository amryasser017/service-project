import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-06 - Email empty, password valid
// Technique: BVA 0 | Data: '' / QaPass2026!
// Expected: Alert 'email: Invalid email address'
try {
	SB.loginUI('', GlobalVariable.QA_PASSWORD)
	SB.expectText(SB.ERROR, 'Invalid email address')
} finally {
	SB.close()
}
