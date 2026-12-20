import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-18 - Weak password shows the inline hint while typing
// Technique: EP invalid (inline) | Data: abc
// Expected: Field hint 'Add more characters, letters and numbers' is displayed
try {
	SB.open('/register')
	SB.type('#password', 'abc')
	SB.expectText('form', 'Add more characters, letters and numbers')
} finally {
	SB.close()
}
