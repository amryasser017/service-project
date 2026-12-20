import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-10 - Remove a professional field chip and save
// Technique: EP valid | Data: click 'Remove Testing'
// Expected: Chip disappears; toast 'Profile saved'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')
	SB.click('button[aria-label="Remove Testing"]')
	SB.clickText('button', 'Save profile')
	SB.expectToast('success', 'Profile saved')
} finally {
	SB.close()
}
