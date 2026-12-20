import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-08 - Password of exactly 128 characters
// Technique: BVA max (128) | Data: qa.s1@skillbridge.dev / 'p' x 128
// Expected: Accepted by validation, refused: 'Incorrect email or password'
try {
	SB.loginUI(GlobalVariable.S1_EMAIL, 'p' * 128)
	SB.expectText(SB.ERROR, 'Incorrect email or password')
} finally {
	SB.close()
}
