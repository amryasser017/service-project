import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-06 - Change display name on Settings
// Technique: EP valid | Data: name='Shady QA Profile'
// Expected: Toast 'Name updated everywhere'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/settings')
	SB.fill('#n', 'Shady QA Profile')
	SB.click("form:has(#n) button[type='submit']")
	SB.expectToast('success', 'Name updated everywhere')
} finally {
	SB.close()
}
