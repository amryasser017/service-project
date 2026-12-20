import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-02 - Bio of exactly 1500 characters
// Technique: BVA max (1500) | Data: 'b' x 1500
// Expected: Toast 'Profile saved'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')
	SB.fill('#b', 'b' * 1500)
	SB.clickText('button', 'Save profile')
	SB.expectToast('success', 'Profile saved')
} finally {
	SB.close()
}
