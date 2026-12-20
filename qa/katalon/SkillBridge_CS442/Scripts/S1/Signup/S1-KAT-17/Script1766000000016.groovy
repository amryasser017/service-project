import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-17 - Email of 121 characters
// Technique: BVA max+1 (121) | Data: 114-char local part + '@qa.dev'
// Expected: Alert '<=120 characters'
try {
	SB.register('Katalon Tester', SB.emailOfLength(121), 'Welcome2026')
	SB.expectText(SB.ERROR, '<=120 characters')
} finally {
	SB.close()
}
