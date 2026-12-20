import static com.kms.katalon.core.testobject.ObjectRepository.findTestObject
import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import internal.GlobalVariable as GlobalVariable
import qa.SB as SB

// S1-KAT-15 - Password of 129 characters
// Technique: BVA max+1 (129) | Data: 'a1' x 64 + 'a'
// Expected: Alert '<=128 characters'
try {
	SB.register('Katalon Tester', SB.uniqueEmail('kat15'), ('a1' * 64) + 'a')
	SB.expectText(SB.ERROR, '<=128 characters')
} finally {
	SB.close()
}
