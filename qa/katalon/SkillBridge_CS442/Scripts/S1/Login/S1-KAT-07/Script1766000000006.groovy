import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-07 - Password of 129 characters
// Technique: BVA max+1 (129) | Data: qa.s1@skillbridge.dev / 'p' x 129
// Expected: Alert '<=128 characters'
try {
	SB.loginUI(GlobalVariable.S1_EMAIL, 'p' * 129)
	SB.expectText(SB.ERROR, '<=128 characters')
} finally {
	SB.close()
}
