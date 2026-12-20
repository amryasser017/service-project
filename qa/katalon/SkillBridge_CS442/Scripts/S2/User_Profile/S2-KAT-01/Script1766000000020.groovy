import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-01 - Save a valid bio
// Technique: EP valid | Data: bio='Katalon bio text.'
// Expected: Toast 'Profile saved'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')
	SB.fill('#b', 'Katalon bio text.')
	SB.clickText('button', 'Save profile')
	SB.expectToast('success', 'Profile saved')
} finally {
	SB.close()
}
