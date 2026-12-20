import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-04 - Location of exactly 80 characters
// Technique: BVA max (80) | Data: 'L' x 80
// Expected: Toast 'Profile saved'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')
	SB.fill('#lo', 'L' * 80)
	SB.clickText('button', 'Save profile')
	SB.expectToast('success', 'Profile saved')
} finally {
	SB.close()
}
