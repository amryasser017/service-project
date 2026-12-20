import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S2-KAT-03 - Bio of 1501 characters
// Technique: BVA max+1 (1501) | Data: 'b' x 1501
// Expected: Error toast 'bio: Too big ... <=1500 characters'
try {
	SB.loginAs(GlobalVariable.S2_EMAIL, '/profile')
	SB.fill('#b', 'b' * 1501)
	SB.clickText('button', 'Save profile')
	SB.expectToast('error', '<=1500 characters')
} finally {
	SB.close()
}
